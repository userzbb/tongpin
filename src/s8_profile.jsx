const F = 'Noto Sans SC'
const C = { page:'#FFFFFF', surface:'#F7F7FA', ink:'#14141B', ink2:'#5F5F6D', ink3:'#6C6C77', line:'#ECECF2', pri:'#FF3D68', priSoft:'#FFEDF1', vio:'#6C4CF1', vioSoft:'#F2EEFF', green:'#12B76A' }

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

const Chip = ({ label }) => (
  <Frame px={12} py={7} rounded={14} bg={C.surface}>
    <Text font={F} size={12} color={C.ink2}>{label}</Text>
  </Frame>
)

const Stat = ({ v, l }) => (
  <Frame flex="col" gap={3} items="center" grow={1} py={10} rounded={14} bg={C.surface}>
    <Text font={F} size={14} weight={700} color={C.ink}>{v}</Text>
    <Text font={F} size={10} color={C.ink3}>{l}</Text>
  </Frame>
)

const Thumb = ({ a, b }) => (
  <Frame w={98} h={112} rounded={14} overflow="hidden" bg={a}>
    <Frame position="absolute" x={0} y={0} w={98} h={112}
      fills={[linearGradient([[a, 0], [b, 1]], { transform: [[0, 1, 0], [-1, 0, 1]] })]} />
    <Ellipse position="absolute" x={32} y={30} w={34} h={34} bg="#3B2A3C" opacity={0.18} />
    <Frame position="absolute" x={14} y={68} w={70} h={60} rounded={35} bg="#3B2A3C" opacity={0.15} />
  </Frame>
)

return (
<Frame name="08 他人主页" x={1320} y={920} w={390} h={844} flex="col" bg={C.page} overflow="hidden">

  <Frame name="Hero" w="fill" h={410} position="relative" overflow="hidden">
    <Frame position="absolute" x={0} y={0} w={390} h={410}
      fills={[linearGradient([['#F8CBA8', 0], ['#EBA39B', 0.45], ['#B57F9B', 1]], { transform: [[0, 1, 0], [-1, 0, 1]] })]} />
    <Ellipse position="absolute" x={-70} y={-90} w={280} h={280} bg="#FFFFFF" opacity={0.22} blur={50} />
    <Ellipse position="absolute" x={210} y={20} w={240} h={240} bg="#FFDCC2" opacity={0.28} blur={60} />
    <Ellipse position="absolute" x={128} y={104} w={134} h={140} bg="#3A2730" opacity={0.24} />
    <Ellipse position="absolute" x={138} y={136} w={114} h={120} bg="#5A3B44" opacity={0.16} />
    <Frame position="absolute" x={178} y={244} w={34} h={40} bg="#3A2730" opacity={0.16} />
    <Frame position="absolute" x={62} y={284} w={266} h={230} rounded={133} bg="#3A2730" opacity={0.2} />
    <Frame position="absolute" x={0} y={176} w={390} h={234}
      fills={[linearGradient([['#00000000', 0], ['#00000080', 0.6], ['#000000A8', 1]], { transform: [[0, 1, 0], [-1, 0, 1]] })]} />

    <Status c="#FFFFFF" />

    <Frame name="Photo dots" position="absolute" x={0} y={56} w={390} flex="row" gap={5} justify="center">
      <Frame w={22} h={3} rounded={2} bg="#FFFFFF" />
      <Frame w={6} h={3} rounded={2} bg="#FFFFFF80" />
      <Frame w={6} h={3} rounded={2} bg="#FFFFFF80" />
      <Frame w={6} h={3} rounded={2} bg="#FFFFFF80" />
    </Frame>

    <Frame position="absolute" x={18} y={64} w={36} h={36} rounded={18} bg="#00000033" items="center" justify="center">
      <Icon name="lucide:chevron-left" size={20} color="#FFFFFF" />
    </Frame>
    <Frame position="absolute" x={336} y={64} w={36} h={36} rounded={18} bg="#00000033" items="center" justify="center">
      <Icon name="lucide:ellipsis" size={20} color="#FFFFFF" />
    </Frame>

    <Frame position="absolute" x={22} y={282} flex="col" gap={8}>
      <Frame flex="row" gap={8} items="center">
        <Text font={F} size={27} weight={700} color="#FFFFFF" letterSpacing={1}>林知夏</Text>
        <Text font={F} size={19} color="#FFFFFFCC">26</Text>
        <Icon name="lucide:badge-check" size={18} color="#FFFFFF" />
      </Frame>
      <Frame flex="row" gap={10} items="center">
        <Frame flex="row" gap={4} items="center">
          <Icon name="lucide:map-pin" size={12} color="#FFFFFFB3" />
          <Text font={F} size={12} color="#FFFFFFB3">北京 · 朝阳区</Text>
        </Frame>
        <Frame flex="row" gap={4} items="center">
          <Frame w={5} h={5} rounded={3} bg={C.green} />
          <Text font={F} size={12} color="#FFFFFFB3">刚刚活跃</Text>
        </Frame>
      </Frame>
    </Frame>
  </Frame>

  <Frame name="Sheet" w="fill" flex="col" gap={16} px={24} pt={20} grow={1} overflow="hidden">
    <Frame flex="row" gap={10}>
      <Stat v="92%" l="同频度" />
      <Stat v="3.2km" l="距离" />
      <Stat v="INFP" l="性格" />
    </Frame>

    <Frame flex="col" gap={7}>
      <Text font={F} size={12} weight={600} color={C.ink3} letterSpacing={1}>关于我</Text>
      <Text font={F} size={13} lineHeight={21} color={C.ink} w="fill">做品牌设计的，周末多半在山里或电影资料馆。不擅长寒暄，但话题对上能聊一整晚。</Text>
    </Frame>

    <Frame flex="col" gap={9}>
      <Text font={F} size={12} weight={600} color={C.ink3} letterSpacing={1}>兴趣</Text>
      <Frame flex="row" gap={8} wrap={true} rowGap={8}>
        <Chip label="咖啡探店" />
        <Chip label="独立电影" />
        <Chip label="徒步" />
        <Chip label="爵士乐" />
        <Chip label="摄影" />
      </Frame>
    </Frame>

    <Frame flex="col" gap={9}>
      <Text font={F} size={12} weight={600} color={C.ink3} letterSpacing={1}>语音介绍</Text>
      <Frame w="fill" flex="row" items="center" gap={12} p={12} rounded={16} bg={C.surface}>
        <Frame w={36} h={36} rounded={18} bg={C.pri} items="center" justify="center">
          <Icon name="lucide:play" size={15} color="#FFFFFF" />
        </Frame>
        <Frame flex="row" gap={3} items="center" grow={1}>
          {[8, 14, 20, 12, 18, 24, 16, 10, 14, 20, 12, 8, 16, 22, 10].map((h) => <Frame w={3} h={h} rounded={1.5} bg="#CFCFDA" />)}
        </Frame>
        <Text font={F} size={11} color={C.ink3}>0:12</Text>
      </Frame>
    </Frame>

  </Frame>

  <Frame name="Action bar" w="fill" flex="col" bg={C.page}>
    <Frame w="fill" h={1} bg={C.line} />
    <Frame w="fill" flex="row" gap={10} px={24} py={12} items="center">
      <Frame w={52} h={52} rounded={26} bg={C.surface} items="center" justify="center">
        <Icon name="lucide:heart-handshake" size={22} color={C.ink2} />
      </Frame>
      <Frame grow={1} h={52} rounded={26} items="center" justify="center" bg={C.pri} shadow="0 12 26 #FF3D6840">
        <Frame flex="row" gap={7} items="center">
          <Icon name="lucide:message-circle" size={17} color="#FFFFFF" />
          <Text font={F} size={15} weight={600} color="#FFFFFF">发消息</Text>
        </Frame>
      </Frame>
    </Frame>
    <Frame w="fill" h={20} items="center" justify="center">
      <Frame w={134} h={5} rounded={3} bg={C.ink} />
    </Frame>
  </Frame>
</Frame>
)
