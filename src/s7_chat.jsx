const F = 'Noto Sans SC'
const C = { page:'#FFFFFF', surface:'#F6F6F9', ink:'#14141B', ink2:'#5F5F6D', ink3:'#6C6C77', line:'#ECECF2', pri:'#FF3D68', priSoft:'#FFEDF1', vio:'#6C4CF1', vioSoft:'#F2EEFF', green:'#12B76A' }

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

const Face = ({ size, a, b }) => (
  <Frame w={size} h={size} rounded={size / 2} overflow="hidden" bg={a}>
    <Frame position="absolute" x={0} y={0} w={size} h={size}
      fills={[linearGradient([[a, 0], [b, 1]], { transform: [[0, 1, 0], [-1, 0, 1]] })]} />
    <Ellipse position="absolute" x={size * 0.31} y={size * 0.16} w={size * 0.38} h={size * 0.38} bg="#FFFFFF" opacity={0.34} />
    <Frame position="absolute" x={size * 0.09} y={size * 0.63} w={size * 0.82} h={size * 0.6} rounded={size * 0.41} bg="#FFFFFF" opacity={0.26} />
  </Frame>
)

const Left = ({ text, avatar, w }) => (
  <Frame flex="row" gap={8} items="end">
    {avatar ? <Face size={28} a="#F8CBA8" b="#C4869E" /> : <Frame w={28} />}
    <Frame w={w} rounded={16} roundedTL={5} bg={C.page} px={14} py={11}>
      <Text font={F} size={14} lineHeight={21} color={C.ink} w="fill" textAutoResize="height">{text}</Text>
    </Frame>
  </Frame>
)

const Right = ({ text, w }) => (
  <Frame flex="row" justify="end">
    <Frame w={w} rounded={16} roundedTR={5} px={14} py={11}
      fills={[linearGradient([['#FF6B86', 0], ['#FF3D68', 1]], { transform: [[0, 1, 0], [-1, 0, 1]] })]}>
      <Text font={F} size={14} lineHeight={21} color="#FFFFFF" w="fill" textAutoResize="height">{text}</Text>
    </Frame>
  </Frame>
)

const voiceBars = [6, 12, 18, 10, 16, 22, 14, 8, 12, 18, 10, 6]

return (
<Frame name="07 聊天" x={880} y={920} w={390} h={844} flex="col" bg={C.surface} overflow="hidden">
  <Frame name="Nav" w="fill" flex="col" bg={C.page}>
    <Status />
    <Frame w="fill" h={52} flex="row" justify="between" items="center" px={18}>
      <Icon name="lucide:chevron-left" size={26} color={C.ink} />
      <Frame grow={1} flex="row" gap={9} items="center" justify="center">
        <Face size={32} a="#F8CBA8" b="#C4869E" />
        <Frame flex="col" gap={1}>
          <Text font={F} size={15} weight={600} color={C.ink}>林知夏</Text>
          <Frame flex="row" gap={4} items="center">
            <Frame w={5} h={5} rounded={3} bg={C.green} />
            <Text font={F} size={10} color={C.ink3}>在线 · 3.2km</Text>
          </Frame>
        </Frame>
      </Frame>
      <Icon name="lucide:ellipsis" size={22} color={C.ink2} />
    </Frame>
    <Frame w="fill" h={1} bg={C.line} />
  </Frame>

  <Frame name="Thread" w="fill" grow={1} flex="col" gap={14} px={16} pt={16} overflow="hidden">
    <Frame w="fill" items="center">
      <Frame px={10} py={4} rounded={10} bg="#FFFFFF">
        <Text font={F} size={10} color={C.ink3}>今天 14:02</Text>
      </Frame>
    </Frame>

    <Frame name="Icebreaker" w="fill" rounded={18} bg={C.page} p={16} flex="col" gap={10} border="#00000000">
      <Frame w="fill" flex="row" justify="between" items="center">
        <Frame flex="row" gap={6} items="center">
          <Icon name="lucide:sparkles" size={13} color={C.vio} />
          <Text font={F} size={11} weight={600} color={C.vio} letterSpacing={0.5}>同频话题</Text>
        </Frame>
        <Frame flex="row" gap={3} items="center">
          <Icon name="lucide:refresh-cw" size={11} color={C.ink3} />
          <Text font={F} size={10} color={C.ink3}>换一个</Text>
        </Frame>
      </Frame>
      <Text font={F} size={14} lineHeight={22} color={C.ink} w="fill">如果周末突然多出一天完全空着，你会怎么过？</Text>
      <Frame w="fill" flex="row" gap={8}>
        <Frame px={12} py={7} rounded={13} bg={C.vioSoft}>
          <Text font={F} size={11} weight={600} color={C.vio}>用它开场</Text>
        </Frame>
        <Frame px={12} py={7} rounded={13} bg="#F1F1F5">
          <Text font={F} size={11} color={C.ink2}>自己写</Text>
        </Frame>
      </Frame>
    </Frame>

    <Left w={282} text="我可能会去山里待一整天，什么都不想。" avatar={true} />
    <Right w={288} text="听起来太好了，我上次去香山就迷路了 🥲" />
    <Left w={282} text="迷路反而有意思，下次带你去一条不会迷的。" avatar={false} />
    <Right w={132} text="成交。" />

    <Frame flex="row" gap={8} items="center">
      <Face size={28} a="#F8CBA8" b="#C4869E" />
      <Frame rounded={16} roundedTL={5} bg={C.page} flex="row" items="center" gap={10} pl={10} pr={14} py={10} w={168}>
        <Frame w={30} h={30} rounded={15} bg={C.vioSoft} items="center" justify="center">
          <Icon name="lucide:play" size={13} color={C.vio} />
        </Frame>
        <Frame flex="row" gap={2.5} items="center" grow={1}>
          {voiceBars.map((h) => <Frame w={2.5} h={h} rounded={1.5} bg="#C9C9D4" />)}
        </Frame>
        <Text font={F} size={10} color={C.ink3}>0:08</Text>
      </Frame>
    </Frame>

    <Frame w="fill" items="center" pt={2}>
      <Frame flex="row" gap={4} items="center">
        <Icon name="lucide:check-check" size={11} color={C.ink3} />
        <Text font={F} size={10} color={C.ink3}>已读</Text>
      </Frame>
    </Frame>
  </Frame>

  <Frame name="Composer" w="fill" flex="col" bg={C.page}>
    <Frame w="fill" h={1} bg={C.line} />
    <Frame w="fill" flex="row" items="center" gap={10} px={14} py={10}>
      <Icon name="lucide:plus" size={22} color={C.ink2} />
      <Frame grow={1} h={40} rounded={20} bg={C.surface} flex="row" items="center" px={14} gap={8}>
        <Text font={F} size={13} color={C.ink3} grow={1}>说点什么…</Text>
        <Icon name="lucide:smile" size={18} color={C.ink3} />
      </Frame>
      <Frame w={36} h={36} rounded={18} items="center" justify="center"
        fills={[linearGradient([['#FF6B86', 0], ['#FF3D68', 1]], { transform: [[0, 1, 0], [-1, 0, 1]] })]}>
        <Icon name="lucide:arrow-up" size={18} color="#FFFFFF" />
      </Frame>
    </Frame>
    <Frame w="fill" h={20} items="center" justify="center">
      <Frame w={134} h={5} rounded={3} bg={C.ink} />
    </Frame>
  </Frame>
</Frame>
)
