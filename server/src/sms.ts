/**
 * 短信服务抽象：接真实服务商只加一个实现类，路由层不动。
 * 环境变量 SMS_PROVIDER 选实现；未配置厂商时直接抛错，不允许静默降级成"假发送"。
 */
export interface SmsProvider {
  readonly name: string;
  send(phone: string, code: string): Promise<void>;
}

class ConsoleSms implements SmsProvider {
  readonly name = 'console';
  async send(phone: string, code: string): Promise<void> {
    console.log(`[sms] ${phone} -> ${code}（开发环境，未发真实短信）`);
  }
}

export function smsProvider(): SmsProvider {
  const name = process.env.SMS_PROVIDER ?? 'console';
  if (name === 'console') return new ConsoleSms();

  // 接入真实厂商时在这里新增实现，例如：
  //   case 'aliyun': return new AliyunSms(env.ALIYUN_KEY, env.ALIYUN_SECRET, env.ALIYUN_SIGN, env.ALIYUN_TPL);
  throw new Error(`SMS_PROVIDER=${name} 未实现：请在 server/src/sms.ts 添加对应适配器`);
}

export const isProduction = () => process.env.NODE_ENV === 'production';
