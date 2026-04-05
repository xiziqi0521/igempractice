# SynthOS — Component Library
 
> **iGEM 2025 Practice Project** · 8 Interactive Components · Pure HTML / CSS / JS · No Framework
 
一个面向合成生物学主题的前端组件库，包含 8 个可独立使用的交互组件，覆盖 WebGL 着色器、粒子场、ODE 模拟器、基因线路图等。
 
---
 
## 目录结构
 
```
synthos/
├── index.html      # 主页面，所有组件的 Demo 展示
├── style.css       # 全局样式 & 组件样式（CSS 变量驱动）
└── script.js       # 所有组件的 JS 逻辑（8 个模块）
```
 
---
 
## 快速启动
 
**方式一：直接用浏览器打开**
 
```bash
open index.html
```
 
> 注意：WebGL Shader 组件需要 WebGL 支持，建议使用 Chrome / Firefox 最新版。
 
**方式二：Node.js 本地服务器（推荐）**
 
```bash
# 使用 npx 启动静态服务器
npx serve .
 
# 或者用 http-server
npx http-server . -p 3000
```
 
然后在浏览器访问 `http://localhost:3000`。
 
> ⚠️ 直接运行 `node script.js` 是无效的——`script.js` 是浏览器端脚本，依赖 `document`、`window`、`requestAnimationFrame` 等浏览器 API，不能在 Node.js 环境直接执行。
 
---
 
## 组件一览
 
| # | 组件名 | 技术要点 |
|---|--------|----------|
| 01 | **Custom Cursor** | 三层光标（dot / ring / trail），`rAF` 线性插值惰性跟随 |
| 02 | **Infinite Scroll Ticker** | 纯 CSS `animation` 无缝滚动，hover 暂停，渐变遮罩 |
| 03 | **WebGL Plasma Shader** | WebGL + GLSL，FBM 噪声 + Plasma 场 + DNA 螺旋 hint |
| 04 | **Particle Field** | Canvas 2D，Verlet 积分，鼠标斥力，粒子连线 |
| 05 | **Interactive Gene Circuit** | Canvas 绘制基因线路图，三种信号模式（ACTIVE / SILENT / PULSE） |
| 06 | **ODE Gene Expression Simulator** | 4 阶 Runge-Kutta，Hill 函数动力学，实时参数滑块 |
| 07 | **Gene Regulatory Network** | D3 `forceSimulation` 力导向图，14 节点 18 边，drag + tooltip |
| 08 | **Animated Data Visualization** | Canvas 折线图，入场动画，IntersectionObserver，Tab 切换 |
 
---
 
## 依赖
 
所有依赖均通过 CDN 加载，**无需 npm install**：
 
```html
<!-- Three.js r128（WebGL 辅助） -->
<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
 
<!-- D3.js v7（力导向图） -->
<script src="https://cdnjs.cloudflare.com/ajax/libs/d3/7.8.5/d3.min.js"></script>
```
 
字体通过 Google Fonts 加载：`Bebas Neue` / `Syne` / `Space Mono` / `DM Sans`。
 
---
 
## 设计规范
 
所有颜色和字体通过 CSS 变量统一管理，修改 `style.css` 顶部的 `:root` 即可全局生效：
 
```css
:root {
  --ink:   #03060f;   /* 主背景色 */
  --cyan:  #00ffe0;   /* 主强调色 */
  --acid:  #c6ff47;   /* 次强调色 */
  --mag:   #ff2b6d;   /* 警告/抑制色 */
  --blue:  #3d5aff;   /* 激活/TF 色 */
}
```
 
---
 
## 常见问题
 
**Q：网页中为什么有代码显示？**  
A：每个组件 section 底部的代码块（深色背景 + 语法高亮）是**有意设计的展示元素**，用于说明组件的核心实现思路。如不需要，删除 `index.html` 中对应的 `<div class="code-block">` 即可。
 
**Q：WebGL Shader 显示空白？**  
A：请确认浏览器支持 WebGL。在 Chrome 地址栏访问 `chrome://gpu` 查看 GPU 加速状态。
 
**Q：字体/样式未加载？**  
A：若使用 Node.js 自定义服务器，请确保 `.css` 文件以 `Content-Type: text/css` 返回，`.js` 文件以 `Content-Type: application/javascript` 返回，否则浏览器会拒绝加载。
 
---
 
## 技术栈
 
- **渲染**：Canvas 2D · WebGL / GLSL · SVG (D3)
- **动画**：requestAnimationFrame · CSS Animation · CSS Scroll-driven Animation
- **数值计算**：Runge-Kutta 4th Order · Hill Function · Verlet Integration · FBM Noise
- **框架**：无（Vanilla JS）
 
---
 
*SynthOS Component Library — iGEM 2025 Practice*
 
