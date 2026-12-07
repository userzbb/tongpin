const F = 'Noto Sans SC'
const C = { page:'#FFFFFF', surface:'#F7F7FA', ink:'#14141B', ink2:'#5F5F6D', ink3:'#6C6C77', line:'#ECECF2', pri:'#FF3D68', priSoft:'#FFEDF1', vio:'#6C4CF1', vioSoft:'#F2EEFF', gold:'#FFB020', green:'#12B76A', greenSoft:'#E9F8F1' }

const Status = ({ c = C.ink }) => (
  <Frame name="Status bar" w="fill" h={44} flex="row" justify="between" items="center" px={26} pt={6}>
    <Text font={F} size={14} weight={600} color={c}>9:41</Text>
    <Frame flex="row" gap={5} items="center">
      <Icon name="lucide:signal-high" size={15} color={c} />
      <Icon name="lucide:wifi" size={15} color={c} />
      <Icon name="lucide:battery-full" size={17} color={c} />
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

const Stat = ({ v, l }) => (
  <Frame flex="col" gap={2} items="center" grow={1}>
    <Text font={F} size={17} weight={700} color={C.ink}>{v}</Text>
    <Text font={F} size={11} color={C.ink3}>{l}</Text>
  </Frame>
)

const Divider = () => <Frame w={1} h={26} bg={C.line} />

const Item = ({ icon, label, value, tint, badge }) => (
  <Frame w="fill" flex="row" items="center" gap={12} py={13} px={24}>
    <Frame w={32} h={32} rounded={10} bg={tint || C.surface} items="center" justify="center">
      <Icon name={icon} size={16} color={C.ink2} />
    </Frame>
    <Text font={F} size={14} color={C.ink} grow={1}>{label}</Text>
    {badge ? <Frame px={8} py={3} rounded={9} bg={C.greenSoft}><Text font={F} size={10} weight={600} color="#0B7D50">{badge}</Text></Frame> : null}
    {value ? <Text font={F} size={12} color={C.ink3}>{value}</Text> : null}
    <Icon name="lucide:chevron-right" size={16} color="#C4C4CF" />
  </Frame>
)

return (
<Frame name="09 我的" x={0} y={1840} w={390} h={844} flex="col" bg={C.page} overflow="hidden">

  <Frame name="Cover" w="fill" h={172} position="relative" overflow="hidden"
    fills={[linearGradient([['#FF7A93', 0], ['#FF3D68', 0.42], ['#6C4CF1', 1]], { transform: [[0, 1, 0], [-1, 0, 1]] })]}>
    <Ellipse position="absolute" x={220} y={-60} w={260} h={260} bg="#FFFFFF" opacity={0.16} blur={40} />
    <Status c="#FFFFFF" />
    <Text position="absolute" x={24} y={94} font={F} size={21} weight={700} color="#FFFFFF" letterSpacing={1}>我的</Text>
    <Frame position="absolute" x={326} y={92} w={36} h={36} rounded={18} bg="#FFFFFF26" items="center" justify="center">
      <Icon name="lucide:settings" size={18} color="#FFFFFF" />
    </Frame>
  </Frame>

  <Frame name="Identity" w="fill" px={24} position="relative">
    <Frame position="absolute" x={24} y={-46} w={92} h={92} rounded={46} overflow="hidden" stroke="#FFFFFF" strokeWidth={4} bg="#F8CBA8">
      <Frame position="absolute" x={0} y={0} w={92} h={92}
        fills={[linearGradient([['#F8CBA8', 0], ['#C4869E', 1]], { transform: [[0, 1, 0], [-1, 0, 1]] })]} />
      <Ellipse position="absolute" x={28} y={14} w={36} h={36} bg="#FFFFFF" opacity={0.34} />
      <Frame position="absolute" x={8} y={58} w={76} h={56} rounded={38} bg="#FFFFFF" opacity={0.26} />
    </Frame>

    <Frame w="fill" flex="row" justify="between" items="end" pt={52}>
      <Frame flex="col" gap={5}>
        <Frame flex="row" gap={7} items="center">
          <Text font={F} size={20} weight={700} color={C.ink}>段清和</Text>
          <Text font={F} size={13} color={C.ink3}>28</Text>
          <Icon name="lucide:badge-check" size={16} color={C.pri} />
        </Frame>
        <Text font={F} size={12} color={C.ink3}>北京 · 产品经理 · INFP</Text>
      </Frame>
      <Frame px={14} py={8} rounded={16} bg={C.surface}>
        <Text font={F} size={12} weight={500} color={C.ink2}>编辑资料</Text>
      </Frame>
    </Frame>
  </Frame>

  <Frame w="fill" px={24} pt={18}>
    <Frame name="Stats" w="fill" flex="row" items="center" py={14} rounded={18} bg={C.surface}>
      <Stat v="12" l="喜欢我" />
      <Divider />
      <Stat v="8" l="匹配" />
      <Divider />
      <Stat v="34" l="访客" />
    </Frame>
  </Frame>

  <Frame w="fill" px={24} pt={14}>
    <Frame name="Member banner" w="fill" flex="row" items="center" gap={12} px={16} py={13} rounded={18}
      fills={[linearGradient([['#2A2440', 0], ['#4B2A5E', 0.6], ['#7A3057', 1]])]}>
      <Frame w={36} h={36} rounded={18} bg="#FFFFFF1F" items="center" justify="center">
        <Icon name="lucide:crown" size={17} color={C.gold} />
      </Frame>
      <Frame flex="col" gap={2} grow={1}>
        <Text font={F} size={13} weight={600} color="#FFFFFF">同频会员剩余 23 天</Text>
        <Text font={F} size={11} color="#FFFFFF99">无限喜欢 · 查看访客 · 优先推荐</Text>
      </Frame>
      <Frame px={12} py={7} rounded={13} bg={C.gold}>
        <Text font={F} size={11} weight={600} color="#3B2A0A">续费</Text>
      </Frame>
    </Frame>
  </Frame>

  <Frame name="List" w="fill" flex="col" pt={10}>
    <Item icon="lucide:shield-check" label="实名认证" badge="已完成" tint={C.greenSoft} />
    <Frame w="fill" px={24}><Frame w="fill" h={1} bg={C.line} /></Frame>
    <Item icon="lucide:lock" label="隐私与安全" />
    <Frame w="fill" px={24}><Frame w="fill" h={1} bg={C.line} /></Frame>
    <Item icon="lucide:eye" label="谁看过我" value="34 人" />
    <Frame w="fill" px={24}><Frame w="fill" h={1} bg={C.line} /></Frame>
    <Item icon="lucide:bell-ring" label="通知设置" />
    <Frame w="fill" px={24}><Frame w="fill" h={1} bg={C.line} /></Frame>
    <Item icon="lucide:circle-help" label="帮助与反馈" />
  </Frame>

  <Frame grow={1} />
  <TabBar active="me" />
</Frame>
)
