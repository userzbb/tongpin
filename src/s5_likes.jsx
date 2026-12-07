const F = 'Noto Sans SC'
const C = { page:'#FFFFFF', surface:'#F7F7FA', ink:'#14141B', ink2:'#5F5F6D', ink3:'#6C6C77', line:'#ECECF2', pri:'#FF3D68', priSoft:'#FFEDF1', vio:'#6C4CF1', vioSoft:'#F2EEFF', gold:'#FFB020', goldSoft:'#FFF6E5', green:'#12B76A' }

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

const LikeCard = ({ name, age, a, b, when, locked }) => (
  <Frame name={name} w={169} h={236} rounded={22} overflow="hidden" position="relative" bg={a}>
    <Frame position="absolute" x={0} y={0} w={169} h={236}
      fills={[linearGradient([[a, 0], [b, 1]], { transform: [[0, 1, 0], [-1, 0, 1]] })]} />
    <Ellipse position="absolute" x={54} y={62} w={62} h={62} bg="#3B2A3C" opacity={0.2} />
    <Frame position="absolute" x={26} y={128} w={118} h={150} rounded={59} bg="#3B2A3C" opacity={0.17} />
    <Frame position="absolute" x={0} y={126} w={169} h={110}
      fills={[linearGradient([['#00000000', 0], ['#000000A8', 1]], { transform: [[0, 1, 0], [-1, 0, 1]] })]} />

    {locked ? (
      <Frame position="absolute" x={0} y={0} w={169} h={236} bg="#14141B8C" items="center" justify="center" gap={8}>
        <Frame w={34} h={34} rounded={17} bg="#FFFFFF1F" items="center" justify="center">
          <Icon name="lucide:lock" size={16} color="#FFFFFF" />
        </Frame>
        <Text font={F} size={11} weight={500} color="#FFFFFFCC">会员解锁</Text>
      </Frame>
    ) : (
      <Frame position="absolute" x={14} y={172} flex="col" gap={3}>
        <Frame flex="row" gap={6} items="baseline">
          <Text font={F} size={15} weight={600} color="#FFFFFF">{name}</Text>
          <Text font={F} size={12} color="#FFFFFFB3">{age}</Text>
        </Frame>
        <Text font={F} size={10} color="#FFFFFF99">{when}</Text>
      </Frame>
    )}

    {locked ? null : (
      <Frame position="absolute" x={13} y={13} w={26} h={26} rounded={13} bg={C.pri} items="center" justify="center">
        <Icon name="lucide:heart" size={13} color="#FFFFFF" />
      </Frame>
    )}
  </Frame>
)

const Seg = ({ label, on, badge }) => (
  <Frame px={14} py={8} rounded={16} bg={on ? C.ink : C.surface} flex="row" gap={6} items="center">
    <Text font={F} size={12} weight={on ? 600 : 400} color={on ? '#FFFFFF' : C.ink2}>{label}</Text>
    <Text font={F} size={11} weight={500} color={on ? '#FFFFFF99' : C.ink3}>{badge}</Text>
  </Frame>
)

return (
<Frame name="05 谁喜欢我" x={0} y={920} w={390} h={844} flex="col" bg={C.page} overflow="hidden">
  <Status />

  <Frame w="fill" flex="row" justify="between" items="center" px={24} pt={8} pb={14}>
    <Frame flex="col" gap={4}>
      <Text font={F} size={23} weight={700} color={C.ink}>谁喜欢我</Text>
      <Text font={F} size={12} color={C.ink3}>今天有 3 个人喜欢了你</Text>
    </Frame>
    <Frame w={38} h={38} rounded={19} bg={C.surface} items="center" justify="center">
      <Icon name="lucide:sliders-horizontal" size={18} color={C.ink} />
    </Frame>
  </Frame>

  <Frame flex="row" gap={8} px={24} pb={16}>
    <Seg label="全部" badge="12" on={true} />
    <Seg label="超级喜欢" badge="3" on={false} />
    <Seg label="新来的" badge="5" on={false} />
  </Frame>

  <Frame name="Grid" flex="row" wrap={true} columnGap={12} rowGap={12} px={24}>
    <LikeCard name="林知夏" age="26" a="#F8CBA8" b="#C4869E" when="2 小时前 · 朝阳区" />
    <LikeCard name="苏晚" age="24" a="#C3B5FD" b="#6C4CF1" when="今天 09:20 · 海淀区" />
    <LikeCard name="锁定" a="#C7B6E0" b="#7E6AAE" locked={true} />
    <LikeCard name="锁定" a="#A9C6D8" b="#5E7E96" locked={true} />
  </Frame>

  <Frame grow={1} />

  <Frame w="fill" px={24}>
  <Frame name="Member banner" w="fill" flex="row" items="center" gap={12} px={16} py={14} rounded={20}
    fills={[linearGradient([['#2A2440', 0], ['#4B2A5E', 0.6], ['#7A3057', 1]])]}>
    <Frame w={38} h={38} rounded={19} bg="#FFFFFF1F" items="center" justify="center">
      <Icon name="lucide:crown" size={18} color={C.gold} />
    </Frame>
    <Frame flex="col" gap={2} grow={1}>
      <Text font={F} size={13} weight={600} color="#FFFFFF">同频会员</Text>
      <Text font={F} size={11} color="#FFFFFF99">解锁另外 10 位喜欢你的人</Text>
    </Frame>
    <Frame px={14} py={8} rounded={14} bg={C.gold}>
      <Text font={F} size={12} weight={600} color="#3B2A0A">开通</Text>
    </Frame>
  </Frame>
  </Frame>

  <Frame h={10} />
  <TabBar active="likes" />
</Frame>
)
