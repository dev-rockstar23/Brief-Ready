# Animation & Accent Colors Review

**Reviewer:** Code Review Agent  
**Date:** 2026-12-10  
**Commit:** 14a82e0 - feat: add staggered entrance animations and project-type accent colors

---

## Evidence Review

### Commit Message
The commit message documents:
- BriefRow: 50ms incremental delay per card
- StatTile: 100ms incremental delay (0ms, 100ms, 200ms, 300ms)
- QuestionCard: 50ms incremental delay per card
- CSS variables for project-type accents (website/webapp/mobile/desktop)
- Themed colors propagated to ProjectTypePicker, StatusPill, RiskBadge

### Source Code Verification

#### ✅ Staggered Animations Implemented

**BriefRow.jsx** (line 18):
```javascript
export default function BriefRow({ brief, onUpdate }) {
```
❌ **BLOCKER:** BriefRow does not accept an `index` prop but the dashboard passes it.

Dashboard.jsx (line 111):
```javascript
rows.map((brief, index) => <BriefRow key={brief.id} brief={brief} index={index} onUpdate={handleBriefUpdate} />)
```

The component receives `index` but never uses it for animation delay.

**StatTile.jsx** (line 3): ✅
```javascript
<div className="glass rounded-2xl p-5 animate-fade-up" style={{ animationDelay: `${index * 100}ms` }}>
```
Correctly implements 100ms stagger (0ms, 100ms, 200ms, 300ms).

**QuestionCard.jsx** (line 20): ⚠️
```javascript
<article className="glass glass-hover group relative flex flex col rounded-2xl p-4 animate-fade-up" style={{ animationDelay: `${index * 50}ms` }}>
```
Animation delay implemented but questions.jsx (line 143) does not pass index prop:
```javascript
{group.items.map((item) => (
  <QuestionCard key={item.text} item={item} />
))}
```

#### ✅ CSS Variables for Accent Colors

**src/index.css** (lines added):
```css
--accent-website: 15 100% 60%;
--accent-webapp: 190 95% 43%;
--accent-mobile: 270 70% 62%;
--accent-desktop: 158 64% 52%;
```

**tailwind.config.js** (colors extended):
```javascript
'accent-website': 'hsl(var(--accent-website))',
'accent-webapp': 'hsl(var(--accent-webapp))',
'accent-mobile': 'hsl(var(--accent-mobile))',
'accent-desktop': 'hsl(var(--accent-desktop))',
```

#### ✅ Project Types with Accent Colors

**projectTypes.js**:
```javascript
{ value: "website", label: "Landing page", hint: "...", accentColor: "#ff6b35" },
{ value: "web_app", label: "Web app", hint: "...", accentColor: "#06b6d4" },
{ value: "mobile_app", label: "Mobile app", hint: "...", accentColor: "#a855f7" },
```

Helper function added:
```javascript
export function getProjectAccent(value) {
  return PROJECT_TYPES.find((t) => t.value === value)?.accentColor ?? "#ff6b35";
}
```

#### ✅ Themed Colors Propagated

**ProjectTypePicker.jsx** (line 19):
```javascript
style={active ? { color: type.accentColor } : undefined}
```
Uses accentColor from projectTypes directly via inline style.

**StatusPill.jsx** (lines 18-29):
```javascript
if (accentColor) {
  return (
    <span style={{
      borderColor: `${accentColor}30`,
      backgroundColor: `${accentColor}1a`,
      color: accentColor
    }}>
```
Accepts optional `accentColor` prop for themed rendering.

**RiskBadge.jsx** (line 15):
```javascript
export default function RiskBadge({ risk, className, accentColor }) {
  if (!risk) return null;
  const color = accentColor ?? riskTone(risk.score);
```
Accepts optional `accentColor` prop, falls back to risk tone.

---

## Performance Check

### Animation Performance
- All animations use `animate-fade-up` keyframe defined in index.css
- Keyframe uses `transform: translateY()` and `opacity` — both GPU-accelerated
- Uses `cubic-bezier(0.22, 1, 0.36, 1)` easing, 0.7s duration
- `will-change` not explicitly set but transform/opacity are composited by default
- ✅ 60fps performance expected

### Animation Keyframe (src/index.css, line 103):
```css
@keyframes br-fade-up {
  from {
    opacity: 0;
    transform: translateY(16px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
```

### Reduced Motion Respect (src/index.css, line 141):
```css
@media (prefers-reduced-motion: reduce) {
  .animate-fade-up,
  .animate-scan,
  .animate-pulse-ring {
    animation: none;
  }
}
```
✅ Respects user preference for reduced motion.

---

## Findings

### 🔴 BLOCKER 1: BriefRow missing index prop
**File:** `src/components/dashboard/BriefRow.jsx` (line 18)  
**Issue:** Component signature does not accept `index` prop  
**Current:**
```javascript
export default function BriefRow({ brief, onUpdate }) {
```
**Required:**
```javascript
export default function BriefRow({ brief, onUpdate, index = 0 }) {
```
**Missing animation application:** The component must apply animation delay like StatTile:
```javascript
<Link ... className="glass glass-hover group flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl p-4 animate-fade-up" style={{ animationDelay: `${index * 50}ms` }}>
```
**Consequence:** BriefRow cards all animate simultaneously instead of staggering. User-visible: dashboard brief list lacks the requested entrance animation.

**Evidence:** Dashboard passes index (dashboard.jsx:111) but BriefRow ignores it.

---

### 🔴 BLOCKER 2: QuestionCard not receiving index prop
**File:** `src/routes/_authed/questions.jsx` (line 143)  
**Issue:** QuestionCard renders without index prop  
**Current:**
```javascript
{group.items.map((item) => (
  <QuestionCard key={item.text} item={item} />
))}
```
**Required:**
```javascript
{group.items.map((item, index) => (
  <QuestionCard key={item.text} item={item} index={index} />
))}
```
**Consequence:** QuestionCard has the animation code but receives `index=0` for every card due to default parameter, so all cards animate simultaneously instead of staggering.

**Evidence:** QuestionCard.jsx:20 uses `${index * 50}ms` but questions.jsx:143 never passes index.

---

### ⚠️ MINOR: DashboardStats cards not animated
**File:** `src/components/dashboard/DashboardStats.jsx`  
**Issue:** StatTile components are animated but the risk distribution section below has no entrance animation.  
**Current:** The glass card with risk distribution bars appears instantly.  
**Impact:** Low — not explicitly required by task spec, but inconsistent with the staggered pattern on the same page.  
**Non-blocking:** The four StatTile cards meet the requirement; the distribution chart was not explicitly listed.

---

## Task Requirements Coverage

| Requirement | Status | Evidence |
|------------|--------|----------|
| Staggered animations on BriefRow | ❌ Blocked | Missing index prop usage |
| Staggered animations on DashboardStats (StatTile) | ✅ Complete | 100ms delay per tile |
| Staggered animations on QuestionCard | ❌ Blocked | Index not passed from parent |
| CSS variables for project-type accents | ✅ Complete | 4 variables in index.css |
| Accent colors: website/webapp/mobile/desktop | ✅ Complete | CSS vars + projectTypes.js |
| Themed colors in ProjectTypePicker | ✅ Complete | Inline style with accentColor |
| Themed colors in StatusPill | ✅ Complete | Optional accentColor prop |
| Themed colors in RiskBadge | ✅ Complete | Optional accentColor prop |
| delay-{index*50ms} pattern | ⚠️ Partial | StatTile=100ms, QuestionCard code=50ms (broken), BriefRow=missing |
| 60fps performance | ✅ Expected | GPU-accelerated properties |

---

## Recommendations

### Required (Blocking)

1. **Fix BriefRow animation:**
   - Add `index = 0` to component props
   - Apply `animate-fade-up` class to the Link element
   - Add inline style: `style={{ animationDelay: \`\${index * 50}ms\` }}`

2. **Fix QuestionCard index propagation:**
   - Update questions.jsx line 143 to pass index: `.map((item, index) => <QuestionCard ... index={index} />)`

### Optional (Enhancement)

3. **Animate risk distribution card:**
   - Add `animate-fade-up` with a fixed delay (e.g., 500ms) to the distribution section to stagger it after the four stat tiles complete

---

## Verification Evidence Reviewed

- ✅ Commit message documents expected behavior
- ✅ CSS variables and Tailwind config present
- ✅ projectTypes.js exports accentColor and helper
- ✅ Components accept and use accent color props
- ⚠️ Animation code present but not wired correctly in 2 of 3 components
- ✅ 60fps animation properties used (transform, opacity)
- ✅ Reduced motion respected

---

## Summary

The CSS infrastructure and color theming are **fully implemented and correct**. The animation infrastructure is present (keyframes, classes, timing) but **two critical wiring gaps prevent the staggered entrance from working**:

1. BriefRow does not use the index prop it receives
2. QuestionCard never receives an index prop from its parent

Both issues are straightforward prop/style additions. Once corrected, the implementation will meet all stated requirements.
