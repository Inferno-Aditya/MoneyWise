import {
  BackSide,
  InstancedMesh,
  LatheGeometry,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Quaternion,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
  Object3D,
} from 'three'
import pile from './pile.json'
import { coinVertex, coinFragment, glassVertex, glassFragment, baseFragment } from './shaders'
import { capacity, clamp, flightPhase, levelAt, pileSize, trajectory } from './motion'

export type Frame = {
  percent: number
  start: number
  end: number
  delta: number
  flights: number
  phase: number
  glint: number
}

const seats = pile.map(([x, y, z, i, j, k, w]) => {
  const rotation = new Quaternion(i, j, k, w).normalize()
  const up = Math.abs(new Vector3(0, 1, 0).applyQuaternion(rotation).y)
  const support = 0.039 * up + 0.225 * Math.sqrt(Math.max(0, 1 - up * up))
  return { position: new Vector3(x, y, z), rotation, support }
})

function lathe(profile: number[][], segments: number) {
  return new LatheGeometry(
    profile.map(([r, y]) => new Vector2(r, y)),
    segments,
  )
}

export function createScene(canvas: HTMLCanvasElement, context: WebGL2RenderingContext) {
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  renderer.setClearColor(0, 0)
  const camera = new OrthographicCamera(-2, 2, 3, -0.35, 0.1, 30)
  camera.position.set(0, 3.26, 10)
  camera.lookAt(0, 1.39, 0)
  const back = new Scene(),
    front = new Scene()
  const buffer = new WebGLRenderTarget(1, 1, { samples: Math.min(4, renderer.capabilities.maxSamples) })
  const resolution = new Vector2()
  const shape = lathe(
    [
      [0, 0.045],
      [0.68, 0.045],
      [0.8, 0.029],
      [0.9, 0.03],
      [0.955, 0.049],
      [0.998, 0.095],
      [1.02, 0.16],
      [1.023, 0.23],
      [1.023, 1.78],
      [1.02, 1.87],
      [1.005, 1.94],
      [0.978, 1.99],
      [0.927, 2.045],
      [0.82, 2.11],
      [0.765, 2.15],
      [0.744, 2.19],
      [0.744, 2.218],
      [0.772, 2.23],
      [0.777, 2.25],
      [0.767, 2.266],
      [0.743, 2.276],
      [0.743, 2.3],
      [0.775, 2.31],
      [0.785, 2.332],
      [0.77, 2.35],
      [0.747, 2.36],
      [0.747, 2.38],
      [0.806, 2.393],
      [0.821, 2.43],
      [0.811, 2.467],
      [0.777, 2.49],
      [0.735, 2.49],
      [0.702, 2.468],
      [0.696, 2.435],
    ],
    96,
  )
  const night = { value: 0 }
  const rearGlass = new ShaderMaterial({
    uniforms: { night },
    defines: { REAR: 1 },
    side: BackSide,
    vertexShader: glassVertex,
    fragmentShader: glassFragment,
  })
  const glass = new ShaderMaterial({
    uniforms: {
      night,
      interior: { value: buffer.texture },
      resolution: { value: resolution },
      glint: { value: -4 },
    },
    vertexShader: glassVertex,
    fragmentShader: glassFragment,
  })
  back.add(new Mesh(shape, rearGlass))
  const shadow = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      uniforms: {
        count: { value: 0 },
        contacts: { value: seats.slice(0, 9).map(({ position: p }) => new Vector2(p.x, p.z)) },
      },
      vertexShader:
        'varying vec2 point;void main(){point=vec2(position.x,-position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: baseFragment,
      transparent: true,
      depthWrite: false,
    }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = 0.131
  back.add(shadow)
  // Preserve the interior image outside the silhouette, including coins in mid-air.
  const screen = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      uniforms: { frame: { value: buffer.texture } },
      vertexShader: 'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: 'varying vec2 v; uniform sampler2D frame;void main(){gl_FragColor=texture2D(frame,v);}',
      depthTest: false,
      depthWrite: false,
    }),
  )
  screen.frustumCulled = false
  screen.renderOrder = -1
  front.add(screen, new Mesh(shape, glass))

  const coin = lathe(
    [
      [0, -0.034],
      [0.185, -0.034],
      [0.197, -0.039],
      [0.214, -0.039],
      [0.225, -0.029],
      [0.225, 0.029],
      [0.214, 0.039],
      [0.197, 0.039],
      [0.185, 0.034],
      [0, 0.034],
    ],
    32,
  )
  const gold = new ShaderMaterial({
    vertexShader: coinVertex,
    fragmentShader: coinFragment,
    uniforms: { fillHeight: { value: 0 } },
  })
  const coins = new InstancedMesh(coin, gold, capacity + 12)
  coins.frustumCulled = false
  back.add(coins)
  const object = new Object3D()
  const axis = new Vector3(1, 0.37, 0.14).normalize()

  function resize(w: number, h: number) {
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    resolution.set(Math.max(1, Math.round(w * ratio)), Math.max(1, Math.round(h * ratio)))
    renderer.setSize(resolution.x, resolution.y, false)
    buffer.setSize(resolution.x, resolution.y)
    const halfH = Math.max(1.73, (1.27 * h) / w)
    camera.top = halfH
    camera.bottom = -halfH
    camera.right = (halfH * w) / h
    camera.left = -camera.right
    camera.updateProjectionMatrix()
  }

  function draw(frame: Frame) {
    const { percent, start, end, delta, flights, phase, glint } = frame
    const size = pileSize(percent)
    shadow.material.uniforms.count.value = size
    gold.uniforms.fillHeight.value = 0.14 + size * 0.0087
    glass.uniforms.glint.value = glint
    let count = 0
    function place() {
      object.updateMatrix()
      coins.setMatrixAt(count++, object.matrix)
    }
    for (let i = 0; i < size; i++) {
      const seat = seats[i]
      object.position.copy(seat.position)
      object.quaternion.copy(seat.rotation)
      // Interpolate the next coin continuously, keeping its lower contact point grounded.
      const part = clamp(size - i)
      const surface = 1 - clamp((size - i - 1) / 6)
      const settle = 1 - 0.035 * surface * clamp((capacity - size) / 6)
      object.scale.setScalar(Math.sqrt(part) * settle)
      object.position.y -= (1 - object.scale.y) * seat.support
      place()
    }
    if (phase < 1) {
      for (let i = 0; i < flights; i++) {
        const u = flightPhase(phase, i, flights)
        if (u === 0 || u === 1) continue
        const incoming = delta > 0
        const stagger = flights === 1 ? 0 : (0.45 * i) / (flights - 1)
        const contact = incoming ? stagger + (flights === 1 ? 1 : 0.55) * 0.78 : stagger
        const index = Math.max(0, Math.ceil(pileSize(levelAt(start, end, delta, contact))) - 1)
        const seat = seats[index]
        const path = trajectory(u, incoming, i, seat.position)
        object.position.set(path.x, path.y, path.z)
        object.quaternion.copy(seat.rotation)
        object.rotateOnAxis(axis, path.tilt)
        // A temporary coin (e.g. an over-funded goal) dissolves on contact.
        const temporary = start === end
        const fade = temporary ? clamp((incoming ? 1 - u : u) * 6) : 1
        object.scale.setScalar(path.size * fade)
        place()
      }
    }
    coins.count = count
    coins.instanceMatrix.needsUpdate = true
    renderer.setRenderTarget(buffer)
    renderer.render(back, camera)
    renderer.setRenderTarget(null)
    renderer.render(front, camera)
  }

  return {
    draw,
    setDark(dark: boolean) {
      night.value = dark ? 1 : 0
    },
    resize,
    dispose() {
      for (const item of [
        shape,
        coin,
        coins,
        gold,
        glass,
        rearGlass,
        buffer,
        screen.geometry,
        screen.material,
        shadow.geometry,
        shadow.material,
        renderer,
      ])
        item.dispose()
    },
  }
}
