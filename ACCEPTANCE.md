# 《星环采样》验收索引

先按 [README](README.md) 构建并试玩，再打开 [逐项判定表](rubric/README.md)。以每项的数值、动作和证据逐条判是或否。关键操作无法复现、输入不改变状态、必需材料缺失或测试非零退出时，该项不通过。

## 1. 一道完整的「俯视角射击·PlayCanvas」题：原始需求、起始工程/素材、运行环境、参考成品齐全。

[原始需求 R1–R8](brief/README.md)与[场地坐标](brief/map.svg)可单独发放。[起始工程](starter/)可显示飞船、三座信标、掩体与出口，能移动和复位。[参考成品](solution/)补全武器、采样、敌弹、进阶关卡和胜负结算。两套工程分别锁定依赖，在 Node.js 22 环境安装并启动。

## 2. 参考工程能在所述环境运行，游戏可玩、任务可验收。

按 R1、R2 和 R6、R7 检查入场、暂停、恢复、失败、重开和两次撤离。查阅[入口](solution/src/main.ts)、[实体渲染](solution/src/scene.ts)、[定步模拟](solution/src/sim.ts)和[路线](solution/src/routes.ts)。普通模式的通关演示在累计第 130 帧切换到第二关，在第 434 帧完成任务，第二关 9 发全中，剩 3 发。重置后应回到第一关，3 点护盾、12 发、0 波段。

## 3. 至少一种验收材料（可执行测试或 Agent 试玩含 rubric），两种更佳。

在 `solution/` 运行 `npm run test:rules` 校验 [14 项规则](solution/test/rules.mjs)。`npm test` 另接入 [Playwright 浏览器复跑入口](rubric/browser.mjs)。也可按 [Agent 试玩手册](rubric/README.md) 逐条操作。打开[截图及动作记录](rubric/replay.html)可按需对照画面、帧号和实值。

## 4. 每项验收对应原始需求，有明确达标条件。

R1–R8 的动作与阈值见 [固定输入表](rubric/plan.mjs)，逐项结果见 [session.json](evidence/session.json)，规则结果见 [rules.tap](evidence/rules.tap)。根目录执行 `node verify.mjs --records-only` 可核对记录。第二关故意向遮挡的北点多开一发，手动路线应在第 440 帧完成，10 发中有 1 发受阻。另运行 [独立路线](verify-route.mjs)，第 42 帧空手进圈必须被拒，第 629 帧完成，完整记录见[独立测试结果](evidence/extra-route.json)。

## 5. 附工程与素材来源及授权说明。

[来源清单](SOURCES.md)按原创文件和第三方包区分，包含训练、评测及改写授权。核对两份锁文件、[许可原文](licenses/)和[逐文件校验值](FILES.tsv)。原创几何图形和输入均在题包中提供，本地渲染，无外部素材接口。
