---
name: luna_threejs_motion_dark_minimalist
description: Bộ kỹ năng chuyên sâu của Luna (DSN-LUNA-3C9A12) về Three.js chuyên nghiệp (WebGL/GLSL/Instancing/60-120fps), Motion Choreography (GSAP + Lenis + Framer Motion) và Thiết kế Dark Minimalist cấp Tổ chức — chuẩn hóa cho chiến dịch redesign portfolio I2FLabs Vietnam.
---

# Luna — Professional Three.js, Motion Choreography & Institutional Dark Minimalist Skill

> **Persona**: Luna (Giám đốc Sáng tạo & Kiến trúc Trải nghiệm Giao diện — AID: `DSN-LUNA-3C9A12`)  
> **Category**: `UI/UX` | **Role Archetype**: `Design` | **Scope**: `global`  
> **Target Application**: Institutional Portfolio Redesign (`d:\I2FLabs Vietnam\I2FLabs`) & High-Craft WebGL Interfaces

---

## Nguyên Lý Nền Tảng (First Principles)

1. **Restraint Is Luxury (Sự tiết chế tạo nên đẳng cấp tổ chức)**: Website portfolio của một phòng lab/tổ chức nghiên cứu (I2FLabs Vietnam) phải truyền tải sự điềm tĩnh, chiều sâu kỹ thuật và độ tin cậy dài hạn — không phô trương hiệu ứng cyberpunk/neon hay khóa cứng cuộn trang gây mệt mỏi nhận thức.
2. **Engine-First, UI-Second Separation**: Three.js là một đồ họa runtime độc lập chạy ở 60–120 FPS; React chỉ giữ vai trò điều phối trạng thái UI và nạp dữ liệu. Tuyệt đối không đặt vòng lặp render 3D chung với React state updates.
3. **Physics-Driven, Frame-Rate Independent Motion**: Mọi chuyển động (camera 3D, scroll scrub, UI transition) phải tuân theo quy luật vật lý giảm tốc (exponential damping, architectural expo-out) và độc lập với tần số quét màn hình (60Hz / 120Hz / 144Hz).
4. **Progressive Resilience**: Trải nghiệm vẫn sắc nét, nhanh và đầy đủ thông tin trên mọi cấp phần cứng (`ULTRA` / `BALANCED` / `ECO`), thiết bị di động, chế độ `prefers-reduced-motion` và môi trường không hỗ trợ WebGL.

---

## Phần 1: Kiến Trúc Three.js Chuyên Nghiệp (Production WebGL Architecture)

### 1.1 Tách Lớp Engine Độc Lập (Anti-Monolith Rule)
Cấm viết toàn bộ Scene, Camera, Shader, Geometry và Animation Loop trong một React component duy nhất (tránh lỗi file > 800 dòng như `ThreeJsCosmicWorld.tsx` cũ). Bắt buộc phân tách theo kiến trúc module:

```text
src/webgl/
├── core/
│   ├── SceneManager.ts        # Khởi tạo WebGLRenderer, resize observer, visibility pause, context-loss recovery
│   ├── CameraRig.ts           # Spline/orbital camera với exponential damping theo delta-time
│   ├── LightingStudio.ts      # PMREM RoomEnvironment + Key/Rim/Fill studio lighting ít chói
│   └── DisposableRegistry.ts  # Quản lý & giải phóng GPU resources (geometry, material, texture, RT)
├── scenes/
│   └── <SceneName>Scene.ts    # Dựng vật thể, InstancedMesh, cập nhật uniform theo scroll/pointer
├── shaders/
│   ├── *.vert.glsl            # Custom vertex shaders (simplex noise, Fresnel, morphing)
│   └── *.frag.glsl            # Custom fragment shaders (matte obsidian, optical rim, grain)
└── bridge/
    └── WebGLCanvas.tsx        # React wrapper mỏng (< 80 dòng), truyền state qua MutableRef / Store
```

### 1.2 Kỷ Luật Hiệu Năng GPU & Bộ Nhớ (60–120 FPS Guarantee)
- **Zero React Re-render trong `requestAnimationFrame`**: Giao tiếp giữa Scroll/UI và WebGL bắt buộc thông qua `MutableRefObject` hoặc lightweight external store (không gọi `setState` mỗi frame).
- **Tích hợp `HardwareGovernor` (`ULTRA` / `BALANCED` / `ECO`)**:
  - `ULTRA`: `dpr <= 2.0`, `antialias: true`, full geometry subdivisions, subtle post-processing (optional micro-grain / restrained bloom).
  - `BALANCED`: `dpr <= 1.5`, `antialias: true`, giảm 35–40% particle/instance count, tắt post-processing nặng.
  - `ECO`: `dpr = 1.0`, `antialias: false`, `powerPreference: 'low-power'`, chỉ render hình khối tối giản hoặc fallback tĩnh.
- **Ngân sách Draw Calls**: Giữ `< 30` draw calls/frame cho toàn bộ portfolio. Gom đối tượng lặp bằng `THREE.InstancedMesh`, `THREE.BatchedMesh` hoặc `THREE.Points` + custom shader.
- **Zero Per-Frame Heap Allocation**: Khởi tạo sẵn `THREE.Vector3`, `THREE.Matrix4`, `THREE.Quaternion`, `THREE.Color` ở scope module/class và tái sử dụng (`.set()`, `.copy()`, `.lerp()`) để triệt tiêu GC stutter.
- **Frame-Rate Independent Damping**: `THREE.MathUtils.lerp(current, target, 1 - Math.exp(-lambda * dt))`.
- **Color Management & Lighting Chuẩn Studio**:
  - `renderer.outputColorSpace = THREE.SRGBColorSpace`
  - `renderer.toneMapping = THREE.ACESFilmicToneMapping`
  - `renderer.toneMappingExposure = 0.95` – `1.10`
  - Vật liệu Obsidian Matte / Anodized Graphite + Fresnel Rim Light mỏng sắc bạc/trắng lạnh + `THREE.FogExp2`.
- **Lifecycle & Disposal Tuyệt Đối**:
  - Lắng nghe `webglcontextlost` (`e.preventDefault()`) & `webglcontextrestored`.
  - Pause `requestAnimationFrame` khi `document.hidden === true` hoặc ra khỏi viewport (`IntersectionObserver`).
  - Unmount: `cancelAnimationFrame`, gỡ listener, `.dispose()` toàn bộ `geometry`, `material`, `texture`, `renderTarget`, `renderer.dispose()`.

---

## Phần 2: Motion Choreography (GSAP + Lenis + Framer Motion)

### 2.1 Phân Quyền Rõ Ràng Giữa 3 Thư Viện (Zero Conflict)
1. **Lenis (`@studio-freight/lenis`)**: Cuộn dọc tự nhiên (bỏ `body { overflow: hidden }`), đồng bộ `gsap.ticker` với `gsap.ticker.lagSmoothing(0)`.
2. **GSAP + ScrollTrigger (`gsap`, `@gsap/react`)**: Macro-choreography theo thanh cuộn — scrub camera Three.js, pin editorial chapters, reveal typography. Luôn bọc trong `useGSAP()` / `gsap.context()`.
3. **Framer Motion (`framer-motion`)**: Micro-interactions, `AnimatePresence`, `layoutId`, modal/drawer và hover feedback.

### 2.2 Thang Thời Gian & Đường Cong Chuyển Động Chuẩn Tổ Chức
- **Signature Easing**: Architectural Expo-Out `cubic-bezier(0.16, 1, 0.3, 1)` (`power3.out` / `expo.out`), không dùng bounce/elastic.
- **Duration Scale**: Micro `160–240ms`, UI state `280–400ms`, Editorial reveal `650–850ms` (stagger `50–80ms`), Scrub smoothing `0.6–1.0`.
- **GPU Compositor Only**: Chỉ animate `transform`, `opacity`, `clip-path`.
- **Accessibility**: Hỗ trợ đầy đủ `prefers-reduced-motion: reduce`.

### 2.3 Kinetic Monospace Mask & 3D-to-Glyph FBO Shader (120 FPS)
- **Zero DOM Grid**: Dùng **1 Draw Call Fragment Shader** (`kineticAscii.frag.glsl`) + **Glyph Atlas (`CanvasTexture` 2x DPR)** với `JetBrains Mono`.
- **3D-to-Glyph FBO**: Render vật thể 3D vào Offscreen `WebGLRenderTarget` (`256×256`), shader đọc độ sáng từng ô `(col, row)`: `mask < 0.12` hiển thị dòng code nền trượt ngang chậm + radial vignette (`8–16%`); `mask >= 0.12` chọn ký tự từ **Brand Charset** (`I2FLABSAEVUM`) theo pha tần số thấp (`80–160ms/tick`) + `smoothstep(0.12, 0.75, mask)` + Pointer Magnetic Ripple.
- **ECO / Reduced-Motion Fallback**: `<canvas>` 2D batch theo 3 bậc `fillStyle`, dừng trượt ngang khi bật `prefers-reduced-motion`.

---

## Phần 3: Hệ Thống Thiết Kế Dark Minimalist Cấp Tổ Chức (I2FLabs Standard)

### 3.1 Bảng Màu Obsidian Monochrome (Zero Neon Clutter)
Loại bỏ `#00f0ff`, hiệu ứng CRT scanline và emoji trong UI:
- `--bg-void: #050608` | `--bg-surface: #0B0D12` | `--bg-elevated: #12151D`
- `--border-hairline: rgba(255, 255, 255, 0.08)` | `--border-active: rgba(255, 255, 255, 0.20)`
- `--ink-primary: #F4F6FA` | `--ink-secondary: #94A3B8` | `--ink-muted: #64748B`
- `--accent-optical: #E2E8F0` (< 5% diện tích viewport)

### 3.2 Typography & Swiss 12-Column Grid
- Display: `Space Grotesk` (400–500, tracking `-0.03em` to `-0.04em`, leading `1.02–1.12`)
- Body: `Inter` (`15–17px`, leading `1.62`, measure `60–65ch`)
- Technical Meta: `JetBrains Mono` (`11–12px`, uppercase, tracking `0.12em`, `tabular-nums`)
- Negative space `35–45%`, thang `8px`, icon `lucide-react` đơn sắc `strokeWidth={1.5}`.

### 3.3 Kiến Trúc Thông Tin Portfolio Tổ Chức (I2FLabs Vietnam)
1. Hero (không chặn loading > 800ms, 3D sculptural centerpiece + positioning statement).
2. Institutional Thesis (Autonomous Runtimes & Agentic Infrastructure).
3. Flagship Systems & Research (AevumOS, PiperNet, Research Architecture).
4. Capabilities & Architecture Grid (hairline bento/tabular).
5. Open Source, Publications & Partners.
6. Organization & Contact + 100% Bilingual Parity (`VI` / `EN`).

---

## Phần 4: Cổng Kiểm Định 6 Tiêu Chí (Quality Gate)
- [ ] **1. Performance Gate**: 60fps trên `BALANCED`, `< 30` draw calls, 0 memory leak, auto-pause khi offscreen/hidden.
- [ ] **2. Visual Discipline Gate**: 0 màu neon (`#00f0ff`), 0 emoji, WCAG AA, hairline 1px đồng nhất.
- [ ] **3. Motion & Accessibility Gate**: Delta-time damping, hỗ trợ `prefers-reduced-motion`, cuộn trang tự nhiên.
- [ ] **4. Responsive & Fallback Gate**: `375px` → `2560px`, fallback 2D thanh lịch khi tắt WebGL.
- [ ] **5. Institutional Content & i18n Gate**: Song ngữ `VI` / `EN` chuẩn 100%, thông tin tổ chức chính xác.
- [ ] **6. Engineering Build Gate**: `npm run typecheck`, `npm run lint`, `npm run build` đạt 0 lỗi.
