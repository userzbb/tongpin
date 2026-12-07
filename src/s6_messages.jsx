const F = 'Noto Sans SC'
const C = { page:'#FFFFFF', surface:'#F7F7FA', ink:'#14141B', ink2:'#5F5F6D', ink3:'#6C6C77', line:'#ECECF2', pri:'#FF3D68', priSoft:'#FFEDF1', vio:'#6C4CF1', vioSoft:'#F2EEFF', gold:'#FFB020', green:'#12B76A' }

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

const Face = ({ size, a, b, ring }) => (
  <Frame name="Face" w={size} h={size} rounded={size / 2} overflow="hidden" stroke={ring || C.page} strokeWidth={2} bg={a}>
    <Frame position="absolute" x={0} y={0} w={size} h={size}
      fills={[linearGradient([[a, 0], [b, 1]], { transform: [[0, 1, 0], [-1, 0, 1]] })]} />
    <Ellipse position="absolute" x={size * 0.31} y={size * 0.16} w={size * 0.38} h={size * 0.38} bg="#FFFFFF" opacity={0.34} />
    <Frame position="absolute" x={size * 0.09} y={size * 0.63} w={size * 0.82} h={size * 0.6} rounded={size * 0.41} bg="#FFFFFF" opacity={0.26} />
  </Frame>
)

const Row = ({ name, a, b, time, msg, unread, tag }) => (
  <Frame name={name} w="fill" flex="row" gap={12} px={24} py={9.5} items="center">
    <Frame position="relative" w={54} h={54}>
      <Face size={54} a={a} b={b} />
      <Frame position="absolute" x={40} y={40} w={11} h={11} rounded={6} bg={C.green} stroke={C.page} strokeWidth={2} />
    </Frame>
    <Frame flex="col" gap={5} w="fill">
      <Frame w="fill" flex="row" justify="between" items="center">
        <Frame flex="row" gap={6} items="center">
          <Text font={F} size={15} weight={600} color={C.ink}>{name}</Text>
          {tag ? <Frame px={6} py={2} rounded={6} bg={C.vioSoft}><Text font={F} size={9} weight={600} color={C.vio}>{tag}</Text></Frame> : null}
        </Frame>
        <Text font={F} size={11} color={C.ink3}>{time}</Text>
      </Frame>
      <Frame w="fill" flex="row" justify="between" items="center" gap={10}>
        <Text font={F} size={13} color={C.ink2} w={220} truncate={true}>{msg}</Text>
        {unread ? (
          <Frame w={18} h={18} rounded={9} bg={C.pri} items="center" justify="center">
            <Text font={F} size={10} weight={600} color="#FFFFFF">{unread}</Text>
          </Frame>
        ) : null}
      </Frame>
    </Frame>
  </Frame>
)

return (
<Frame name="06 消息" x={440} y={920} w={390} h={844} flex="col" bg={C.page} overflow="hidden">
  <Status />

  <Frame w="fill" flex="row" justify="between" items="center" px={24} pt={6} pb={14}>
    <Text font={F} size={23} weight={700} color={C.ink}>消息</Text>
    <Frame flex="row" gap={16} items="center">
      <Icon name="lucide:square-pen" size={20} color={C.ink2} />
      <Icon name="lucide:bell" size={21} color={C.ink2} />
    </Frame>
  </Frame>

  <Frame w="fill" px={24}>
    <Frame name="Search" w="fill" h={40} rounded={13} bg={C.surface} flex="row" items="center" px={12} gap={8}>
      <Icon name="lucide:search" size={16} color={C.ink3} />
      <Text font={F} size={13} color={C.ink3}>搜索昵称或聊天记录</Text>
    </Frame>
  </Frame>

  <Frame name="New matches" w="fill" flex="col" gap={10} pt={20} pb={14}>
    <Frame w="fill" flex="row" justify="between" items="center" px={24}>
      <Text font={F} size={12} weight={600} color={C.ink} letterSpacing={1}>新匹配</Text>
      <Frame flex="row" gap={4} items="center">
        <Text font={F} size={11} color={C.ink3}>5 位</Text>
        <Icon name="lucide:chevron-right" size={13} color={C.ink3} />
      </Frame>
    </Frame>
    <Frame flex="row" gap={14} px={24}>
      <Face size={54} a="#FFD3A5" b="#FD6585" />
      <Face size={54} a="#C3B5FD" b="#6C4CF1" />
      <Face size={54} a="#B7E4C7" b="#4FA97C" />
      <Face size={54} a="#FDE68A" b="#E2A03F" />
      <Face size={54} a="#A5C8FF" b="#3E7BFA" />
    </Frame>
  </Frame>

  <Frame w="fill" h={1} bg={C.line} />

  <Frame name="Conversations" w="fill" flex="col" pt={6}>
    <Row name="林知夏" a="#F8CBA8" b="#C4869E" time="刚刚" msg="那家咖啡店周六还去吗？我想试试手冲" unread="2" tag="话题" />
    <Row name="苏晚" a="#C3B5FD" b="#6C4CF1" time="12:40" msg="[语音] 0:08" unread={null} tag="语音" />
    <Row name="周予安" a="#B7E4C7" b="#4FA97C" time="昨天" msg="哈哈这个梗我笑了一整天" unread={null} tag={null} />
    <Row name="陈屿" a="#A5C8FF" b="#3E7BFA" time="昨天" msg="周末爬山那组照片我发你看" unread={null} tag={null} />
    <Row name="黎莓" a="#FDE68A" b="#E2A03F" time="周一" msg="好呀，那就这么定了" unread={null} tag={null} />
    <Row name="乔木" a="#F5B9C4" b="#CF5C7A" time="周一" msg="你也玩滑板？我最近在学 ollie" unread={null} tag={null} />
  </Frame>

  <Frame grow={1} />

  <TabBar active="chat" />
</Frame>
)
