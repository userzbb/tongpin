const F = 'Noto Sans SC'
const C = { page:'#F7F7FA', card:'#FFFFFF', ink:'#14141B', ink2:'#5F5F6D', ink3:'#6C6C77', line:'#ECECF2', pri:'#FF3D68', priSoft:'#FFEDF1', vio:'#6C4CF1', vioSoft:'#F2EEFF', green:'#12B76A', danger:'#B42318', priDeep:'#C81C41' }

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

const Section = ({ title }) => (
  <Frame w="fill" px={24} pt={15} pb={8}>
    <Text font={F} size={11} weight={600} color={C.ink3} letterSpacing={1}>{title}</Text>
  </Frame>
)

const Card = ({ children }) => (
  <Frame w="fill" px={24}>
    <Frame name="Card" w="fill" flex="col" rounded={18} bg={C.card} overflow="hidden">{children}</Frame>
  </Frame>
)

const HR = ({ inset }) => (
  <Frame w="fill" px={inset}>
    <Frame w="fill" h={1} bg={C.line} />
  </Frame>
)

const Toggle = ({ on }) => (
  <Frame w={46} h={27} rounded={14} bg={on ? C.pri : '#D9D9E3'} justify={on ? 'end' : 'start'} items="center" px={3}>
    <Frame w={21} h={21} rounded={11} bg="#FFFFFF" shadow="0 1 3 #0000002E" />
  </Frame>
)

const Row = ({ label, hint, right, last }) => (
  <Frame w="fill" flex="col">
    <Frame w="fill" flex="row" items="center" gap={10} px={16} py={12}>
      <Frame flex="col" gap={2} grow={1}>
        <Text font={F} size={14} color={C.ink}>{label}</Text>
        {hint ? <Text font={F} size={11} color={C.ink3}>{hint}</Text> : null}
      </Frame>
      {right}
    </Frame>
    {last ? null : <HR inset={0} />}
  </Frame>
)

const Value = ({ text }) => (
  <Frame flex="row" gap={4} items="center">
    <Text font={F} size={12.5} color={C.ink3}>{text}</Text>
    <Icon name="lucide:chevron-right" size={15} color="#C4C4CF" />
  </Frame>
)

const Seg = ({ items, active }) => (
  <Frame w="fill" flex="row" gap={4} p={4} rounded={14} bg={C.page}>
    {items.map((t) => (
      <Frame grow={1} items="center" py={8} rounded={10} bg={t === active ? C.card : C.page}
        shadow={t === active ? '0 1 3 #14141B1A' : '0 0 0 #00000000'}>
        <Text font={F} size={12.5} weight={t === active ? 600 : 400} color={t === active ? C.ink : C.ink2}>{t}</Text>
      </Frame>
    ))}
  </Frame>
)

const DualSlider = ({ from, to, labels }) => (
  <Frame w="fill" flex="col" gap={10} px={16} pb={12}>
    <Frame w="fill" position="relative" h={24}>
      <Frame position="absolute" x={0} y={10} w="fill" h={4} rounded={2} bg={C.page} />
      <Frame position="absolute" x={from} y={10} w={to - from} h={4} rounded={2} bg={C.pri} />
      <Frame position="absolute" x={from - 11} y={1} w={22} h={22} rounded={11} bg={C.card} stroke={C.pri} strokeWidth={2} shadow="0 2 6 #14141B24" />
      <Frame position="absolute" x={to - 11} y={1} w={22} h={22} rounded={11} bg={C.card} stroke={C.pri} strokeWidth={2} shadow="0 2 6 #14141B24" />
    </Frame>
    <Frame w="fill" flex="row" justify="between">
      <Text font={F} size={11} color={C.ink3}>{labels[0]}</Text>
      <Text font={F} size={11} color={C.ink3}>{labels[1]}</Text>
    </Frame>
  </Frame>
)

const SingleSlider = ({ to }) => (
  <Frame w="fill" px={16} pb={12}>
    <Frame w="fill" position="relative" h={24}>
      <Frame position="absolute" x={0} y={10} w={310} h={4} rounded={2} bg={C.page} />
      <Frame position="absolute" x={0} y={10} w={to} h={4} rounded={2} bg={C.pri} />
      <Frame position="absolute" x={to - 11} y={1} w={22} h={22} rounded={11} bg={C.card} stroke={C.pri} strokeWidth={2} shadow="0 2 6 #14141B24" />
    </Frame>
  </Frame>
)

return (
<Frame name="10 设置" x={440} y={1840} w={390} h={844} flex="col" bg={C.page} overflow="hidden">
  <Frame w="fill" flex="col" bg={C.card}>
    <Status />
    <Frame w="fill" h={52} flex="row" justify="between" items="center" px={18}>
      <Icon name="lucide:chevron-left" size={26} color={C.ink} />
      <Text font={F} size={15} weight={600} color={C.ink}>设置</Text>
      <Text font={F} size={13} weight={500} color={C.priDeep}>保存</Text>
    </Frame>
  </Frame>

  <Section title="发现偏好" />
  <Card>
    <Frame w="fill" flex="col" gap={10} px={16} pt={12} pb={14}>
      <Text font={F} size={13} color={C.ink} w="fill">想看到</Text>
      <Seg items={['男生', '女生', '都可以']} active="都可以" />
    </Frame>
    <HR inset={0} />
    <Frame w="fill" flex="row" items="center" justify="between" px={16} pt={12} pb={9}>
      <Text font={F} size={13} color={C.ink}>年龄范围</Text>
      <Frame flex="row" gap={6} items="center">
        <Frame px={9} py={4} rounded={8} bg={C.priSoft}><Text font={F} size={11} weight={600} color={C.priDeep}>22</Text></Frame>
        <Text font={F} size={11} color={C.ink3}>–</Text>
        <Frame px={9} py={4} rounded={8} bg={C.priSoft}><Text font={F} size={11} weight={600} color={C.priDeep}>30</Text></Frame>
      </Frame>
    </Frame>
    <DualSlider from={62} to={190} labels={['18 岁', '45 岁']} />
    <HR inset={0} />
    <Frame w="fill" flex="row" items="center" justify="between" px={16} pt={12} pb={9}>
      <Text font={F} size={13} color={C.ink}>距离范围</Text>
      <Text font={F} size={11} weight={600} color={C.ink2}>10 km 内</Text>
    </Frame>
    <SingleSlider to={62} />
  </Card>

  <Section title="展示与隐私" />
  <Card>
    <Row label="显示我的在线状态" hint="关闭后对方看不到你是否在线" right={<Toggle on={true} />} />
    <Row label="仅展示实名用户" right={<Toggle on={true} />} />
    <Row label="隐藏我的距离" right={<Toggle on={false} />} />
    <Row label="照片可见范围" right={<Value text="仅匹配对象" />} last={true} />
  </Card>

  <Section title="账号" />
  <Card>
    <Row label="手机号" right={<Value text="138****6621" />} />
    <Row label="注销账号" hint="将清空所有匹配与聊天记录" right={<Icon name="lucide:chevron-right" size={15} color="#C4C4CF" />} last={true} />
  </Card>

  <Frame grow={1} />

  <Frame w="fill" px={24} pb={16}>
    <Frame w="fill" h={50} rounded={25} items="center" justify="center" bg={C.card}>
      <Text font={F} size={14} weight={500} color={C.danger}>退出登录</Text>
    </Frame>
  </Frame>

  <Frame w="fill" h={22} items="center" justify="center">
    <Frame w={134} h={5} rounded={3} bg={C.ink} />
  </Frame>
</Frame>
)
