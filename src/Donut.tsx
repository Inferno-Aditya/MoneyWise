import { Pie, PieChart } from 'recharts'

export default function Donut({
  data,
  choose,
  hover,
}: {
  data: { category: string; amount: number; fill: string }[]
  choose: (category: string) => void
  hover: (category: string) => void
}) {
  return (
    <PieChart width={160} height={160} accessibilityLayer={false}>
      <Pie
        data={data}
        dataKey="amount"
        nameKey="category"
        innerRadius={56}
        outerRadius={76}
        paddingAngle={data.length > 1 ? 2 : 0}
        cornerRadius={4}
        stroke="none"
        startAngle={90}
        endAngle={-270}
        onMouseEnter={(_, i) => {
          if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) hover(data[i].category)
        }}
        onMouseLeave={() => hover('')}
        onClick={(_, i) => choose(data[i].category)}
        isAnimationActive={false}
      />
    </PieChart>
  )
}
