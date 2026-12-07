const F = 'Noto Sans SC'
const C = { page:'#FFFFFF', surface:'#F7F7FA', ink:'#14141B', ink2:'#5F5F6D', ink3:'#6C6C77', line:'#ECECF2', pri:'#FF3D68', priSoft:'#FFEDF1', priDeep:'#C81C41', vio:'#6C4CF1' }

const Status = () => (
  <Frame name="Status bar" w="fill" h={44} flex="row" justify="between" items="center" px={26} pt={6}>
    <Text font={F} size={14} weight={600} color={C.ink}>9:41</Text>
    <Frame flex="row" gap={5} items="center">
      <Icon name="lucide:signal-high" size={15} color={C.ink} />
      <Icon name="lucide:wifi" size={15} color={C.ink} />
      <Icon name="lucide:battery-full" size={17} color={C.ink} />
    </Frame>
  </Frame>
)

const Chip = ({ label, on }) => (
  <Frame name={label} flex="row" items="center" gap={5} px={14} py={9} rounded={18}
    bg={on ? C.priSoft : C.surface} stroke={on ? C.pri : C.surface} strokeWidth={1}>
    {on ? <Icon name="lucide:check" size={12} color={C.priDeep} /> : null}
    <Text font={F} size={13} weight={on ? 600 : 400} color={on ? C.priDeep : C.ink2}>{label}</Text>
  </Frame>
)

const interests = ['咖啡探店', '徒步登山', '独立电影', '猫奴', 'Livehouse', '摄影', '冲浪', '做饭', '骑行', '主机游戏', '瑜伽', '美术馆', '脱口秀', '露营', '剧本杀', '滑板', '红酒', '爵士乐', '飞盘', '古典乐', '潜水', '烘焙', '摩托车', '天文']
const chosen = ['咖啡探店', '徒步登山', '独立电影', '猫奴']

return (
<Frame name="02 兴趣选择" x={440} y={0} w={390} h={844} flex="col" bg={C.page} overflow="hidden">
  <Status />

  <Frame w="fill" flex="row" justify="between" items="center" px={22} pt={6}>
    <Icon name="lucide:chevron-left" size={26} color={C.ink} />
    <Text font={F} size={12} weight={500} color={C.ink3}>2 / 3</Text>
  </Frame>

  <Frame flex="row" gap={6} px={26} pt={14}>
    <Frame grow={1} h={4} rounded={2} bg={C.pri} />
    <Frame grow={1} h={4} rounded={2} bg={C.pri} />
    <Frame grow={1} h={4} rounded={2} bg={C.line} />
  </Frame>

  <Frame flex="col" px={26} pt={30} gap={12}>
    <Frame flex="col" gap={0}>
      <Text font={F} size={27} weight={700} lineHeight={38} color={C.ink}>你在寻找</Text>
      <Text font={F} size={27} weight={700} lineHeight={38} color={C.ink}>什么样的同频？</Text>
    </Frame>
    <Text font={F} size={13} lineHeight={20} color={C.ink2} w="fill">选择 3–8 个兴趣，我们会优先推荐同好。人数越多，共鸣越少，别贪心。</Text>
  </Frame>

  <Frame name="Interest chips" flex="row" wrap={true} rowGap={10} columnGap={10} px={26} pt={24}>
    {interests.map((t) => <Chip label={t} on={chosen.includes(t)} />)}
  </Frame>

  <Frame grow={1} />

  <Frame w="fill" flex="col" gap={14} px={26} pb={30} pt={10}>
    <Frame w="fill" flex="row" justify="between" items="center">
      <Text font={F} size={12} weight={500} color={C.ink3}>已选 4 / 8</Text>
      <Text font={F} size={12} weight={500} color={C.ink3}>还可选 4 个</Text>
    </Frame>
    <Frame w="fill" h={54} rounded={27} items="center" justify="center" bg={C.pri} shadow="0 12 26 #FF3D6840">
      <Text font={F} size={16} weight={600} color="#FFFFFF">继续</Text>
    </Frame>
  </Frame>

  <Frame w="fill" h={22} items="center" justify="center">
    <Frame w={134} h={5} rounded={3} bg={C.ink} />
  </Frame>
</Frame>
)
