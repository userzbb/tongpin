const F = 'Noto Sans SC'
const C = { page:'#FFFFFF', surface:'#F7F7FA', ink:'#14141B', ink2:'#5F5F6D', ink3:'#6C6C77', line:'#ECECF2', pri:'#FF3D68', priSoft:'#FFEDF1', vio:'#6C4CF1', vioSoft:'#F2EEFF', green:'#12B76A' }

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

const Tab = ({ icon, label, on }) => (
  <Frame name={label} flex="col" items="center" gap={4} grow={1} pt={9}>
    <Icon name={icon} size={23} color={on ? C.pri : C.ink3} />
    <Text font={F} size={10} weight={on ? 600 : 400} color={on ? C.pri : C.ink3}>{label}</Text>
  </Frame>
)

const TabBar = ({ active }) => (
  <Frame name="Tab bar" w="fill" flex="col" bg={C.page}>
    <Frame w="fill" h={1} bg={C.line} />
    <Frame w="fill" flex="row" px={8}>
      <Tab icon="lucide:flame" label="发现" on={active === 'discover'} />
      <Tab icon="lucide:heart" label="喜欢" on={active === 'likes'} />
      <Tab icon="lucide:message-circle" label="消息" on={active === 'chat'} />
      <Tab icon="lucide:user" label="我的" on={active === 'me'} />
    </Frame>
    <Frame w="fill" h={20} items="center" justify="center">
      <Frame w={134} h={5} rounded={3} bg={C.ink} />
    </Frame>
  </Frame>
)

const Tag = ({ label }) => (
  <Frame px={10} py={5} rounded={12} bg="#FFFFFF2E">
    <Text font={F} size={11} weight={500} color="#FFFFFF">{label}</Text>
  </Frame>
)

return (
<Frame name="03 发现" x={880} y={0} w={390} h={844} flex="col" bg={C.page} overflow="hidden">
  <Status />

  <Frame name="Top bar" w="fill" h={52} flex="row" justify="between" items="center" px={24}>
    <Frame flex="row" gap={7} items="center">
      <Icon name="lucide:heart" size={21} color={C.pri} />
      <Text font={F} size={18} weight={700} color={C.ink} letterSpacing={2}>同频</Text>
    </Frame>
    <Frame flex="row" gap={18} items="center">
      <Icon name="lucide:sliders-horizontal" size={22} color={C.ink} />
      <Frame position="relative" w={22} h={22}>
        <Icon name="lucide:bell" size={22} color={C.ink} />
        <Frame position="absolute" x={14} y={-1} w={8} h={8} rounded={4} bg={C.pri} stroke="#FFFFFF" strokeWidth={1.5} />
      </Frame>
    </Frame>
  </Frame>

  <Frame name="Deck" w="fill" h={548} items="center" justify="center" position="relative">
    <Frame name="Card back" position="absolute" x={27} y={26} w={336} h={510} rounded={30} bg="#EDEDF3" />
    <Frame name="Card mid" position="absolute" x={23} y={13} w={344} h={516} rounded={30} bg="#E4E4ED" />

    <Frame name="Card main" position="absolute" x={19} y={0} w={352} h={524} rounded={32} overflow="hidden" flex="col" justify="end" bg="#F3E2DC">
      <Frame name="Photo" position="absolute" x={0} y={0} w={352} h={524} overflow="hidden"
        fills={[linearGradient([['#F8CBA8', 0], ['#EBA39B', 0.45], ['#C4869E', 1]], { transform: [[0, 1, 0], [-1, 0, 1]] })]}>
        <Ellipse position="absolute" x={-70} y={-90} w={270} h={270} bg="#FFFFFF" opacity={0.22} blur={45} />
        <Ellipse position="absolute" x={190} y={10} w={230} h={230} bg="#FFDCC2" opacity={0.3} blur={55} />
        <Ellipse position="absolute" x={124} y={132} w={104} h={108} bg="#3A2730" opacity={0.26} />
        <Ellipse position="absolute" x={130} y={158} w={92} h={96} bg="#5A3B44" opacity={0.2} />
        <Frame position="absolute" x={159} y={244} w={34} h={42} bg="#3A2730" opacity={0.2} />
        <Frame position="absolute" x={66} y={270} w={220} h={254} rounded={110} bg="#3A2730" opacity={0.22} />
      </Frame>

      <Frame name="Photo pill" position="absolute" x={16} y={16} flex="row" gap={6} items="center" px={12} py={7} rounded={15} bg="#FFFFFF33">
        <Icon name="lucide:sparkles" size={13} color="#FFFFFF" />
        <Text font={F} size={11} weight={600} color="#FFFFFF">同频 92%</Text>
      </Frame>

      <Frame name="Scrim" position="absolute" x={0} y={250} w={352} h={274}
        fills={[linearGradient([['#00000000', 0], ['#00000099', 0.55], ['#000000C4', 1]], { transform: [[0, 1, 0], [-1, 0, 1]] })]} />

      <Frame name="Info" w="fill" flex="col" gap={8} p={20}>
        <Frame flex="row" gap={8} items="center">
          <Text font={F} size={26} weight={700} color="#FFFFFF" letterSpacing={1}>林知夏</Text>
          <Text font={F} size={19} weight={400} color="#FFFFFFCC">26</Text>
          <Icon name="lucide:badge-check" size={17} color="#FFFFFF" />
        </Frame>
        <Frame flex="row" gap={10} items="center">
          <Frame flex="row" gap={4} items="center">
            <Icon name="lucide:map-pin" size={12} color="#FFFFFFB3" />
            <Text font={F} size={12} color="#FFFFFFB3">朝阳区 · 3.2km</Text>
          </Frame>
          <Frame flex="row" gap={4} items="center">
            <Frame w={5} h={5} rounded={3} bg={C.green} />
            <Text font={F} size={12} color="#FFFFFFB3">刚刚活跃</Text>
          </Frame>
        </Frame>
        <Frame flex="row" gap={7} pt={2}>
          <Tag label="咖啡探店" />
          <Tag label="独立电影" />
          <Tag label="徒步" />
        </Frame>
      </Frame>
    </Frame>
  </Frame>

  <Frame grow={1} />

  <Frame name="Actions" w="fill" flex="row" justify="center" items="center" gap={24} pt={4}>
    <Frame name="Skip" w={56} h={56} rounded={28} bg="#FFFFFF" stroke={C.line} strokeWidth={1} items="center" justify="center" shadow="0 8 20 #14141B14">
      <Icon name="lucide:x" size={26} color={C.ink2} />
    </Frame>
    <Frame name="Super like" w={52} h={52} rounded={26} bg={C.vioSoft} items="center" justify="center">
      <Icon name="lucide:star" size={24} color={C.vio} />
    </Frame>
    <Frame name="Like" w={68} h={68} rounded={34} items="center" justify="center" shadow="0 12 26 #FF3D6850"
      fills={[linearGradient([['#FF6B86', 0], ['#FF3D68', 1]], { transform: [[0, 1, 0], [-1, 0, 1]] })]}>
      <Icon name="lucide:heart" size={32} color="#FFFFFF" />
    </Frame>
  </Frame>

  <Frame w="fill" items="center" pt={12} pb={6}>
    <Text font={F} size={11} color={C.ink3}>左滑跳过 · 右滑喜欢 · 上滑超级喜欢</Text>
  </Frame>

  <TabBar active="discover" />
</Frame>
)
