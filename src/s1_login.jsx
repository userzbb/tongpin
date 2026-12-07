const F = 'Noto Sans SC'
const C = { page:'#FFFFFF', surface:'#F7F7FA', ink:'#14141B', ink2:'#5F5F6D', ink3:'#6C6C77', line:'#ECECF2', pri:'#FF3D68', pri2:'#FF8AA0', priSoft:'#FFEDF1', vio:'#6C4CF1', vioSoft:'#F2EEFF', gold:'#FFB020', green:'#12B76A' }

const Dot = ({ on }) => <Frame w={6} h={6} rounded={3} bg={on ? C.pri : C.line} />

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

const bars = [10,18,26,38,30,46,58,44,36,52,40,28,20,12]
const Wave = () => (
  <Frame name="Waveform" flex="row" gap={5} items="center" h={60}>
    {bars.map((h, i) => <Frame w={4} h={h} rounded={2} bg={C.pri} opacity={0.35 + (h / 58) * 0.65} />)}
  </Frame>
)

const Social = ({ icon }) => (
  <Frame name="Social login" w={56} h={56} rounded={28} bg={C.page} stroke={C.line} strokeWidth={1} items="center" justify="center">
    <Icon name={icon} size={24} color={C.ink2} />
  </Frame>
)

return (
<Frame name="01 登录" x={0} y={0} w={390} h={844} flex="col" bg={C.page} overflow="hidden">

  <Frame name="Hero" w="fill" h={486} flex="col" items="center" justify="center" gap={0} overflow="hidden"
    fills={[linearGradient([['#FFF1F4', 0], ['#FFFFFF', 1]], { transform: [[0, 1, 0], [-1, 0, 1]] })]}>
    <Ellipse name="Glow coral" position="absolute" x={-90} y={-110} w={340} h={340} bg="#FF7C96" opacity={0.4} blur={80} />
    <Ellipse name="Glow violet" position="absolute" x={210} y={210} w={280} h={280} bg="#8B6CFF" opacity={0.32} blur={80} />
    <Frame name="Brand mark" w={96} h={96} rounded={48} items="center" justify="center"
      fills={[linearGradient([['#FF6B86', 0], ['#FF3D68', 0.55], ['#6C4CF1', 1]], { transform: [[0, 1, 0], [-1, 0, 1]] })]}
      shadow="0 18 40 #FF3D6840">
      <Icon name="lucide:heart" size={42} color="#FFFFFF" />
    </Frame>
    <Frame h={28} />
    <Text name="Wordmark" font={F} size={46} weight={700} color={C.ink} letterSpacing={6}>同频</Text>
    <Frame h={10} />
    <Text font={F} size={14} color={C.ink2} letterSpacing={3}>聊得来，才心动</Text>
    <Frame h={34} />
    <Wave />
  </Frame>

  <Frame grow={1} />

  <Frame name="Login panel" w="fill" flex="col" gap={16} px={26} pb={30}>
    <Frame name="Phone field" w="fill" h={56} rounded={16} bg={C.surface} flex="row" items="center" px={16} gap={12}>
      <Text font={F} size={15} weight={600} color={C.ink}>+86</Text>
      <Frame w={1} h={18} bg="#DCDCE4" />
      <Text font={F} size={15} color={C.ink3} grow={1}>请输入手机号</Text>
      <Icon name="lucide:smartphone" size={18} color={C.ink3} />
    </Frame>

    <Frame name="Primary button" w="fill" h={54} rounded={27} items="center" justify="center" bg={C.pri} shadow="0 12 26 #FF3D6845">
      <Text font={F} size={16} weight={600} color="#FFFFFF">获取验证码</Text>
    </Frame>

    <Frame flex="row" items="center" gap={12}>
      <Frame grow={1} h={1} bg={C.line} />
      <Text font={F} size={11} color={C.ink3}>其他方式登录</Text>
      <Frame grow={1} h={1} bg={C.line} />
    </Frame>

    <Frame flex="row" gap={16} justify="center">
      <Social icon="simple-icons:wechat" />
      <Social icon="simple-icons:tencentqq" />
      <Social icon="simple-icons:apple" />
    </Frame>

    <Frame flex="row" gap={8} items="start" pt={4}>
      <Frame w={14} h={14} rounded={4} stroke="#D8D8E0" strokeWidth={1.5} />
      <Frame flex="col" gap={3} grow={1}>
        <Text font={F} size={11} lineHeight={16} color={C.ink3}>登录即表示同意 <Span color={C.pri}>《用户协议》</Span> 与 <Span color={C.pri}>《隐私政策》</Span></Text>
        <Text font={F} size={11} lineHeight={16} color={C.ink3}>未满 18 周岁禁止注册，平台实名制运营</Text>
      </Frame>
    </Frame>
  </Frame>

  <Frame name="Home indicator area" w="fill" h={22} items="center" justify="center">
    <Frame w={134} h={5} rounded={3} bg={C.ink} />
  </Frame>
</Frame>
)
