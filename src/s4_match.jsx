const F = 'Noto Sans SC'
const C = { ink:'#14141B', pri:'#FF3D68', vio:'#6C4CF1', gold:'#FFB020' }

const Face = ({ size, a, b, ring }) => (
  <Frame name="Face" w={size} h={size} rounded={size / 2} overflow="hidden" stroke={ring} strokeWidth={3} bg={a}>
    <Frame position="absolute" x={0} y={0} w={size} h={size}
      fills={[linearGradient([[a, 0], [b, 1]], { transform: [[0, 1, 0], [-1, 0, 1]] })]} />
    <Ellipse position="absolute" x={size * 0.31} y={size * 0.16} w={size * 0.38} h={size * 0.38} bg="#FFFFFF" opacity={0.34} />
    <Frame position="absolute" x={size * 0.09} y={size * 0.63} w={size * 0.82} h={size * 0.6} rounded={size * 0.41} bg="#FFFFFF" opacity={0.26} />
  </Frame>
)

const Confetti = ({ x, y, w, c, r, o }) => (
  <Frame position="absolute" x={x} y={y} w={w} h={w} rounded={3} bg={c} rotate={r} opacity={o} />
)

return (
<Frame name="04 匹配成功" x={1320} y={0} w={390} h={844} flex="col" items="center" justify="center" bg="#111119" overflow="hidden" position="relative">
  <Ellipse position="absolute" x={-140} y={-130} w={440} h={440} bg={C.pri} opacity={0.5} blur={120} />
  <Ellipse position="absolute" x={170} y={430} w={380} h={380} bg={C.vio} opacity={0.45} blur={120} />

  <Confetti x={44} y={168} w={9} c={C.gold} r={22} o={0.9} />
  <Confetti x={318} y={214} w={7} c="#FFFFFF" r={-14} o={0.55} />
  <Confetti x={68} y={596} w={7} c="#FFFFFF" r={38} o={0.45} />
  <Confetti x={300} y={620} w={10} c={C.pri} r={-28} o={0.8} />
  <Confetti x={206} y={132} w={6} c={C.vio} r={12} o={0.7} />

  <Frame name="Close" position="absolute" x={328} y={56} w={38} h={38} rounded={19} bg="#FFFFFF1A" items="center" justify="center">
    <Icon name="lucide:x" size={19} color="#FFFFFF" />
  </Frame>

  <Text font={F} size={11} weight={600} color="#FFFFFF7A" letterSpacing={5}>IT'S A MATCH</Text>

  <Frame h={26} />

  <Frame name="Faces" flex="row" items="center" justify="center" gap={-18} position="relative" w={206} h={112}>
    <Face size={112} a="#FFD3A5" b="#FD6585" ring="#FFFFFF33" />
    <Face size={112} a="#C3B5FD" b="#6C4CF1" ring="#FFFFFF33" />
    <Frame position="absolute" x={81} y={34} w={44} h={44} rounded={22} bg="#FFFFFF" items="center" justify="center" shadow="0 8 22 #00000055">
      <Icon name="lucide:heart" size={22} color={C.pri} />
    </Frame>
  </Frame>

  <Frame h={30} />

  <Text font={F} size={29} weight={700} color="#FFFFFF" letterSpacing={2}>你们同频了</Text>
  <Frame h={12} />
  <Text font={F} size={13} lineHeight={20} color="#FFFFFFB3" textAlign="center">你和 林知夏 互相喜欢，现在可以聊天了</Text>

  <Frame h={44} />

  <Frame name="Actions" flex="col" gap={12} w={288}>
    <Frame name="Primary" w="fill" h={54} rounded={27} items="center" justify="center" bg={C.pri} shadow="0 14 30 #FF3D6855">
      <Text font={F} size={16} weight={600} color="#FFFFFF">发消息</Text>
    </Frame>
    <Frame name="Secondary" w="fill" h={54} rounded={27} items="center" justify="center" bg="#FFFFFF14" stroke="#FFFFFF26" strokeWidth={1}>
      <Text font={F} size={15} weight={500} color="#FFFFFF">继续看看</Text>
    </Frame>
  </Frame>

  <Frame h={18} />
  <Text font={F} size={11} color="#FFFFFF59">7 天内未互动，匹配将自动解除</Text>

  <Frame position="absolute" x={0} y={812} w={390} h={32} items="center" justify="center">
    <Frame w={134} h={5} rounded={3} bg="#FFFFFF" opacity={0.75} />
  </Frame>
</Frame>
)
