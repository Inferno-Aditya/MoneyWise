// Bake the resting coins once. Only the compact list of transforms ships to the browser.
import RAPIER from '@dimforge/rapier3d-compat'
import { writeFileSync } from 'node:fs'
import { Euler, Quaternion } from 'three'
await RAPIER.init()

let seed = 409
const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
const world = new RAPIER.World({ x: 0, y: -18, z: 0 })
world.timestep = 1 / 120
const radius = 0.225,
  thickness = 0.078,
  floor = 0.14,
  wall = 0.946
const { ColliderDesc: C, RigidBodyDesc: B } = RAPIER
world.createCollider(C.cuboid(2, 0.1, 2).setTranslation(0, floor - 0.1, 0))
for (let i = 0; i < 40; i++) {
  const a = (i * Math.PI) / 20
  world.createCollider(
    C.cuboid(0.085, 2, 0.1)
      .setTranslation(Math.sin(a) * (wall + 0.1), 2, Math.cos(a) * (wall + 0.1))
      .setRotation(new Quaternion().setFromEuler(new Euler(0, a, 0)))
      .setFriction(0.26),
  )
}
const coins = []
for (let i = 0; i < 200; i++) {
  const angle = 2.4 * i
  const distance = 0.52 * Math.sqrt(random())
  const body = world.createRigidBody(
    B.dynamic()
      .setTranslation(distance * Math.cos(angle), 2.8, distance * Math.sin(angle))
      .setRotation(new Quaternion().setFromEuler(new Euler(random() * 2, random() * 6, random() * 2)))
      .setAngvel({ x: 5 * random(), y: 3, z: -4 })
      .setCcdEnabled(true)
      .setAngularDamping(2.5),
  )
  world.createCollider(
    C.roundCylinder(thickness / 2 - 0.008, radius - 0.008, 0.008)
      .setDensity(2)
      .setFriction(0.34)
      .setRestitution(0.12),
    body,
  )
  coins.push(body)
  for (let j = 0; j < 26; j++) world.step()
  // Lock settled lower layers so adding more coins can't disturb their supports.
  if (i >= 12) coins[i - 12].setBodyType(RAPIER.RigidBodyType.Fixed, true)
}
for (let i = 0; i < 280; i++) world.step()
const placed = coins
  .map((c) => {
    const { x, y, z } = c.translation()
    const q = c.rotation()
    return [x, y, z, q.x, q.y, q.z, q.w].map((n) => Number(n.toFixed(5)))
  })
  .sort((a, b) => a[1] - b[1])
console.log(
  'Coin centre heights',
  placed.filter((_, i) => i % 20 === 19).map((p) => p[1]),
)
writeFileSync(
  new URL('../src/jar/pile.json', import.meta.url),
  '[\n' + placed.map((p) => '  ' + JSON.stringify(p)).join(',\n') + '\n]\n',
)
world.free()
