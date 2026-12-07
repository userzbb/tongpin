const { withAppBuildGradle } = require('@expo/config-plugins');

const CMAKE_VERSION = '3.31.5';

/**
 * Windows 上 Android SDK 自带的 CMake 3.22.1 里的 ninja 不支持长路径，
 * RN 的 codegen 对象文件名会超过 260 字符导致构建失败。
 * 这里把 CMake 固定到 3.31.5（需要本机已安装：sdkmanager "cmake;3.31.5"）。
 *
 * 只对 Windows 生效：Linux/CI 用默认版本即可，避免 CI 去下载未预装的 CMake。
 */
module.exports = function withCmakeVersion(config) {
  if (process.platform !== 'win32') return config;

  return withAppBuildGradle(config, (mod) => {
    if (mod.modResults.contents.includes(`version = "${CMAKE_VERSION}"`)) return mod;

    mod.modResults.contents = mod.modResults.contents.replace(
      /^android \{/m,
      `android {
    // 见 plugins/withCmakeVersion.js：Windows 长路径问题
    externalNativeBuild {
        cmake {
            version = "${CMAKE_VERSION}"
        }
    }
`,
    );
    return mod;
  });
};
