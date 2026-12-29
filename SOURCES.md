# 《星环采样》工程与素材来源

## 原创内容

本题由交付方独立拟题并使用 AI 辅助编程、整理测试记录。所有场景均为虚构。起始工程与参考工程共享场地坐标和视觉语言，分别供发题和评测使用。

|文件或目录|作者与制作方法|用途|
|---|---|---|
|`brief/`、根目录文档|交付方撰写规则、坐标图与复核方法|题面、设计说明与验收索引|
|`starter/`、`solution/` 的自编程序、网页、样式与脚本|交付方用 TypeScript、网页标记及脚本编写，依赖另列|可启动骨架与两关参考实现|
|游戏里的飞船、波段靶、护障、出口、光效及界面|交付方设计，使用程序几何与样式绘制|原创图形，无外部角色、贴图或音轨|
|`rubric/`、`verify.mjs`、`verify-route.mjs`、工程内的测试|交付方编写场景、输入与独立判据|自动验证、人工试玩及证据复查|
|`evidence/`|在合成场景中实际运行程序形成的画面与记录|记录输入、帧号、结果与版本信息|
|两个 `package.json`、`tsconfig.json` 及构建配置|交付方按工程需要配置|控制安装与编译|
|两个 `package-lock.json`|npm 根据依赖解析生成|锁定来源及校验值|

交付方对本题原创需求、设计、代码、图形、测试、运行记录和参考成品中拥有权利的部分，授权买方复制、运行、存储、分发、用于 AI 模型训练与评测，并允许改写、加工、组合和衍生制作。测试输入均由题内规则生成，无外部玩家记录、生产数据或账号凭据。界面调用设备已有字体，未分发字体文件。

## 第三方依赖

两份锁文件逐包记录下载地址与 integrity。下表的名称链接到上游，版本号链接到实际锁定的 npm 包。许可证和随包声明逐份保留原文。第三方部分按各自条款使用，前述原创授权仅覆盖自制内容。再次打包时请保留适用的版权及许可声明，尤其是跟随构建结果的 PlayCanvas 引擎。

|项目与锁定版本|作者或维护方|使用范围|许可和随包文件|
|---|---|---|---|
|[@types/webxr](https://github.com/DefinitelyTyped/DefinitelyTyped) [0.5.24](https://registry.npmjs.org/@types/webxr/-/webxr-0.5.24.tgz)|Microsoft Corporation / DefinitelyTyped|starter、solution · XR 类型声明|MIT · [LICENSE](licenses/types-webxr-LICENSE)|
|[@webgpu/types](https://github.com/gpuweb/types) [0.1.74](https://registry.npmjs.org/@webgpu/types/-/types-0.1.74.tgz)|WebGPU Developers|starter、solution · 图形 API 类型声明|BSD-3-Clause · [LICENSE](licenses/webgpu-types-LICENSE)|
|[playcanvas](https://github.com/playcanvas/engine) [2.5.0](https://registry.npmjs.org/playcanvas/-/playcanvas-2.5.0.tgz)|PlayCanvas Ltd.|starter、solution · 实体组件、几何体与渲染|MIT · [LICENSE](licenses/playcanvas-LICENSE)|
|[playwright](https://github.com/microsoft/playwright) [1.66.1](https://registry.npmjs.org/playwright/-/playwright-1.66.1.tgz)|Microsoft Corporation|solution · 可选浏览器回归工具|Apache-2.0 · [LICENSE](licenses/playwright-LICENSE) · [NOTICE](licenses/playwright-NOTICE) · [ThirdPartyNotices.txt](licenses/playwright-ThirdPartyNotices.txt)|
|[playwright-core](https://github.com/microsoft/playwright) [1.66.1](https://registry.npmjs.org/playwright-core/-/playwright-core-1.66.1.tgz)|Microsoft Corporation|solution · 浏览器驱动接口|Apache-2.0 · [LICENSE](licenses/playwright-core-LICENSE) · [NOTICE](licenses/playwright-core-NOTICE) · [ThirdPartyNotices.txt](licenses/playwright-core-ThirdPartyNotices.txt)|
|[typescript](https://github.com/microsoft/TypeScript) [5.8.3](https://registry.npmjs.org/typescript/-/typescript-5.8.3.tgz)|Microsoft Corporation|starter、solution · 静态检查与编译|Apache-2.0 · [LICENSE.txt](licenses/typescript-LICENSE.txt) · [ThirdPartyNoticeText.txt](licenses/typescript-ThirdPartyNoticeText.txt)|

仅在安装阶段取得依赖。题包不携带浏览器、Node.js 运行时、编辑器、系统字体、安装缓存或 `node_modules`。浏览器回归工具由评测者按需安装，常规游玩只需本机静态服务和支持 WebGL 2 的浏览器。

[逐文件清单](FILES.tsv)列出归档中除清单自身外每个文件的来源类别、用途及 SHA-256。
