import type { ComponentProps } from "react";
import { Icon as IconifyIcon } from "@iconify/react";

export type DiscoverProps = ComponentProps<"div">;

export function Discover(props: DiscoverProps) {
  return <div {...props} className={[
    "group/component-03- flex overflow-hidden flex-col items-start w-[390px] h-211 bg-white box-border",
    props.className
  ].filter(Boolean).join(" ")}>
    <div className="flex pt-[6px] pr-[26px] pl-[26px] justify-between items-center self-stretch h-11 shrink-0 box-border">
      <span className="text-sm font-semibold text-[#14141B] shrink-0 font-[Noto_Sans_SC] whitespace-pre-wrap">9:41</span>
      <div className="flex items-center gap-[5px] shrink-0">
        <IconifyIcon icon="lucide:signal-high" className="relative overflow-visible w-[15px] h-[15px] text-[#14141B] box-border shrink-0" />
        <IconifyIcon icon="lucide:wifi" className="relative overflow-visible w-[15px] h-[15px] text-[#14141B] box-border shrink-0" />
        <IconifyIcon icon="lucide:battery-full" className="relative overflow-visible w-[17px] h-[17px] text-[#14141B] box-border shrink-0" />
      </div>
    </div>
    <div className="flex justify-between items-center self-stretch h-13 shrink-0 px-6 box-border">
      <div className="flex items-center gap-[7px] shrink-0">
        <IconifyIcon icon="lucide:heart" className="relative overflow-visible w-[21px] h-[21px] text-[#FF3D68] box-border shrink-0" />
        <span className="mr-[-2px] text-lg font-bold text-[#14141B] shrink-0 font-[Noto_Sans_SC] tracking-[2px] whitespace-pre-wrap">同频</span>
      </div>
      <div className="flex items-center gap-[18px] shrink-0">
        <IconifyIcon icon="lucide:sliders-horizontal" className="relative overflow-visible w-[22px] h-[22px] text-[#14141B] box-border shrink-0" />
        <div className="relative w-[22px] h-[22px] box-border shrink-0">
          <IconifyIcon icon="lucide:bell" className="absolute top-0 left-0 overflow-visible w-[22px] h-[22px] text-[#14141B] box-border" />
          <div className="absolute -top-px left-[14px] w-2 h-2 bg-[#FF3D68] border-[1.5px] border-white border-solid box-border rounded-sm" />
        </div>
      </div>
    </div>
    <div className="flex relative flex-col justify-center items-center self-stretch h-137 box-border shrink-0">
      <div className="absolute top-[26px] left-[27px] w-84 h-[510px] bg-[#EDEDF3] box-border rounded-[30px]" />
      <div className="absolute top-[13px] left-[23px] w-86 h-129 bg-[#E4E4ED] box-border rounded-[30px]" />
      <div className="flex absolute top-0 left-[19px] overflow-hidden flex-col justify-end items-start w-88 h-131 bg-[#F3E2DC] box-border rounded-4xl">
        <div className="absolute top-0 left-0 overflow-hidden w-88 h-131 box-border bg-[linear-gradient(180deg,_#F8CBA8_0%,_#EBA39B_45%,_#C4869E_100%)]">
          <div className="absolute top-[-90px] left-[-70px] w-[270px] h-[270px] bg-white opacity-22 blur-[19.35px] box-border rounded-[50%]" />
          <div className="absolute top-[10px] left-[190px] w-[230px] h-[230px] bg-[#FFDCC2] opacity-30 blur-[23.65px] box-border rounded-[50%]" />
          <div className="absolute top-33 left-31 w-26 h-27 bg-[#3A2730] opacity-26 box-border rounded-[50%]" />
          <div className="absolute top-[158px] left-[130px] w-23 h-24 bg-[#5A3B44] opacity-20 box-border rounded-[50%]" />
          <div className="absolute top-61 left-[159px] w-[34px] h-[42px] bg-[#3A2730] opacity-20 box-border" />
          <div className="absolute top-[270px] left-[66px] w-55 h-[254px] bg-[#3A2730] opacity-22 box-border rounded-[110px]" />
        </div>
        <div className="flex absolute top-4 left-4 items-center gap-[6px] bg-white/20 py-[7px] px-3 rounded-[15px]">
          <IconifyIcon icon="lucide:sparkles" className="relative overflow-visible w-[13px] h-[13px] text-white box-border shrink-0" />
          <span className="text-[11px] font-semibold text-white shrink-0 font-[Noto_Sans_SC] whitespace-pre-wrap">同频 92%</span>
        </div>
        <div className="absolute top-[250px] left-0 w-88 h-[274px] box-border bg-[linear-gradient(180deg,_rgba(0,_0,_0,_0)_0%,_rgba(0,_0,_0,_0.6)_55%,_rgba(0,_0,_0,_0.77)_100%)]" />
        <div className="flex p-5 flex-col items-start self-stretch gap-2 shrink-0">
          <div className="flex items-center gap-2 shrink-0">
            <span className="-mr-px text-[26px] font-bold text-white shrink-0 font-[Noto_Sans_SC] tracking-px whitespace-pre-wrap">林知夏</span>
            <span className="text-[19px] font-normal text-white/80 shrink-0 font-[Noto_Sans_SC] whitespace-pre-wrap">26</span>
            <IconifyIcon icon="lucide:badge-check" className="relative overflow-visible w-[17px] h-[17px] text-white box-border shrink-0" />
          </div>
          <div className="flex items-center gap-[10px] shrink-0">
            <div className="flex items-center gap-1 shrink-0">
              <IconifyIcon icon="lucide:map-pin" className="relative overflow-visible w-3 h-3 text-white box-border shrink-0" />
              <span className="text-xs font-normal text-white/70 shrink-0 font-[Noto_Sans_SC] whitespace-pre-wrap">朝阳区 · 3.2km</span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <div className="w-[5px] h-[5px] bg-[#12B76A] box-border shrink-0 rounded-[3px]" />
              <span className="text-xs font-normal text-white/70 shrink-0 font-[Noto_Sans_SC] whitespace-pre-wrap">刚刚活跃</span>
            </div>
          </div>
          <div className="flex pt-[2px] items-start gap-[7px] shrink-0">
            <div className="flex flex-col items-start bg-white/18 shrink-0 py-[5px] px-[10px] rounded-xl">
              <span className="text-[11px] font-medium text-white font-[Noto_Sans_SC] whitespace-pre-wrap">咖啡探店</span>
            </div>
            <div className="flex flex-col items-start bg-white/18 shrink-0 py-[5px] px-[10px] rounded-xl">
              <span className="text-[11px] font-medium text-white font-[Noto_Sans_SC] whitespace-pre-wrap">独立电影</span>
            </div>
            <div className="flex flex-col items-start bg-white/18 shrink-0 py-[5px] px-[10px] rounded-xl">
              <span className="text-[11px] font-medium text-white font-[Noto_Sans_SC] whitespace-pre-wrap">徒步</span>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div className="w-25 h-7 box-border grow" />
    <div className="flex pt-1 justify-center items-center self-stretch gap-6 shrink-0">
      <div className="flex flex-col justify-center items-center w-14 h-14 bg-white border border-[#ECECF2] shadow-[0px_8px_17.2px_0px_rgba(20,_20,_27,_0.08)] border-solid shrink-0 box-border rounded-[28px]">
        <IconifyIcon icon="lucide:x" className="relative overflow-visible w-[26px] h-[26px] text-[#5F5F6D] box-border shrink-0" />
      </div>
      <div className="flex flex-col justify-center items-center w-13 h-13 bg-[#F2EEFF] box-border shrink-0 rounded-[26px]">
        <IconifyIcon icon="lucide:star" className="relative overflow-visible w-6 h-6 text-[#6C4CF1] box-border shrink-0" />
      </div>
      <div className="flex flex-col justify-center items-center w-17 h-17 shadow-[0px_12px_22.36px_0px_rgba(255,_61,_104,_0.31)] box-border bg-[linear-gradient(180deg,_#FF6B86_0%,_#FF3D68_100%)] shrink-0 rounded-[34px]">
        <IconifyIcon icon="lucide:heart" className="relative overflow-visible w-8 h-8 text-white box-border shrink-0" />
      </div>
    </div>
    <div className="flex pt-3 pb-[6px] flex-col items-center self-stretch shrink-0">
      <span className="text-[11px] font-normal text-[#9B9BAA] shrink-0 font-[Noto_Sans_SC] whitespace-pre-wrap">左滑跳过 · 右滑喜欢 · 上滑超级喜欢</span>
    </div>
    <div className="flex flex-col items-start self-stretch bg-white shrink-0">
      <div className="self-stretch h-px bg-[#ECECF2] box-border shrink-0" />
      <div className="flex items-start self-stretch shrink-0 px-2">
        <div className="flex pt-[9px] flex-col items-center gap-1 grow">
          <IconifyIcon icon="lucide:flame" className="relative overflow-visible w-[23px] h-[23px] text-[#FF3D68] box-border shrink-0" />
          <span className="text-[10px] font-semibold text-[#FF3D68] shrink-0 font-[Noto_Sans_SC] whitespace-pre-wrap">发现</span>
        </div>
        <div className="flex pt-[9px] flex-col items-center gap-1 grow">
          <IconifyIcon icon="lucide:heart" className="relative overflow-visible w-[23px] h-[23px] text-[#9B9BAA] box-border shrink-0" />
          <span className="text-[10px] font-normal text-[#9B9BAA] shrink-0 font-[Noto_Sans_SC] whitespace-pre-wrap">喜欢</span>
        </div>
        <div className="flex pt-[9px] flex-col items-center gap-1 grow">
          <IconifyIcon icon="lucide:message-circle" className="relative overflow-visible w-[23px] h-[23px] text-[#9B9BAA] box-border shrink-0" />
          <span className="text-[10px] font-normal text-[#9B9BAA] shrink-0 font-[Noto_Sans_SC] whitespace-pre-wrap">消息</span>
        </div>
        <div className="flex pt-[9px] flex-col items-center gap-1 grow">
          <IconifyIcon icon="lucide:user" className="relative overflow-visible w-[23px] h-[23px] text-[#9B9BAA] box-border shrink-0" />
          <span className="text-[10px] font-normal text-[#9B9BAA] shrink-0 font-[Noto_Sans_SC] whitespace-pre-wrap">我的</span>
        </div>
      </div>
      <div className="flex flex-col justify-center items-center self-stretch h-5 box-border shrink-0">
        <div className="w-[134px] h-[5px] bg-[#14141B] box-border shrink-0 rounded-[3px]" />
      </div>
    </div>
  </div>;
}

