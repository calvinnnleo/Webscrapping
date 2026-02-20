# QUICK REFERENCE GUIDE

## 📋 Comparison Table

| Aspek | Home | Article Detail | Analytics |
|-------|------|---|-----------|
| **URL** | `/` | `/article/:slug` | `/analytics` |
| **Purpose** | List articles dengan filter | Tampilkan artikel lengkap | Monitor AI token & costs |
| **State Count** | 4 | 0 (params based) | 1 |
| **Main Data Source** | mockArticles | mockArticles + params | mockAnalytics |
| **Layout Type** | Multi-section | Single article | Dashboard |
| **Paginated** | Yes (6/page) | No | Yes (activity logs) |
| **Charts** | None | None | 3 charts |
| **Interactive Filter** | Yes | No | Time range selector |
| **Weather Widget** | Yes | Yes | No |
| **Related Content** | N/A | Yes (related articles) | Yes (activity logs) |
| **Responsive Cols** | 1→2→3 | N/A | 1→2→4 |

---

## 🎯 Key Features Summary

### Home Page Key Points
```
✓ Filter System: Cabang (radio) + Kategori (checkbox)
✓ Search: Full-text across title, summary, category, cabang
✓ Pagination: 6 items per page
✓ Weather: Dynamic per selected cabang
✓ TOP 5: Static top articles
✓ Dashboard: Weather for all branches
✓ Total Sections: 3 (Top 5, Article List, Weather Dashboard)
```

### Article Detail Key Points
```
✓ Content Types: Paragraphs + Sections with subsections
✓ Info Box: Cabang, Sumber, Tanggal
✓ AI Summary: Displayed prominently
✓ Related: 3 articles from same cabang
✓ Weather: Relevant to article cabang
✓ Navigation: Back button at top and bottom
✓ Auto-scroll: To top on mount/slug change
```

### Analytics Key Points
```
✓ Time Ranges: 4 options (daily/weekly/monthly/yearly)
✓ Stats Cards: 4 key metrics
✓ Charts: Line (tokens), Bar (cost), Area (requests)
✓ Logs: Recent + Full activity logs
✓ Aggregation: Smart data grouping by time range
✓ Trends: Positive/negative indicators on stat cards
✓ Responsive: 2-col layout for charts, full-width for area
```

---

## 📊 Data Structure Reference

### Article Object
```typescript
interface Article {
  id: string
  slug: string                    // URL identifier
  title: string
  summary: string                 // AI-generated summary
  category: string
  cabang: string                  // Branch/location
  publishedAt: Date              // ISO date string
  content?: string               // For list view
}
```

### Analytics Data Point
```typescript
interface DataPoint {
  date: string                    // ISO date or aggregated label
  tokens: number                  // Token usage
  cost: number                    // Cost in dollars
  requests: number                // Number of API calls
}
```

### Activity Log Entry
```typescript
interface ActivityLog {
  time: string                    // HH:mm format
  event: string                   // Description
  tokens: number                  // Tokens used
  cost: number                    // Cost
  status: "Success" | "Failed"   // Status
}
```

### Stats Object
```typescript
interface UsageStats {
  totalTokens: number
  totalCost: number
  totalRequests: number
  avgTokensPerRequest: number
}
```

---

## 🎨 Styling Patterns

### Common Classes Used

#### Cards
```html
<!-- Standard card -->
<div class="bg-white border rounded-xl p-6 shadow-sm">

<!-- Featured card -->
<div class="bg-white border-2 rounded-xl p-6 shadow-sm">
```

#### Buttons
```html
<!-- Primary -->
<button class="bg-blue-600 text-white px-6 py-3 rounded-lg">

<!-- Secondary -->
<button class="bg-gray-100 text-gray-700 hover:bg-gray-200 px-4 py-2 rounded-lg">

<!-- Border -->
<button class="border rounded-lg px-4 py-2 hover:shadow-md">
```

#### Typography
```html
<!-- Page Title -->
<h1 class="text-4xl md:text-5xl font-bold">

<!-- Section Title -->
<h2 class="text-3xl font-bold mb-2">

<!-- Subsection -->
<h3 class="text-xl font-bold mb-4">

<!-- Body Text -->
<p class="text-lg leading-relaxed">

<!-- Small Text -->
<p class="text-sm text-gray-600">
```

#### Grid Layouts
```html
<!-- Articles (3 column) -->
<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">

<!-- Stats (4 column) -->
<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">

<!-- Info box (3 column) -->
<div class="grid grid-cols-1 md:grid-cols-3 gap-6">
```

---

## 🔄 Navigation Flows

### User Journey 1: Browse Articles
```
Home
  ├─ Select Cabang → Filtered articles
  ├─ Select Category → Further filtered
  ├─ Enter Search → Search results
  ├─ Click Article Card → Article Detail
  │   ├─ Read content
  │   ├─ Click Related Article → Another Article Detail
  │   └─ Click Back → Home (scroll to articles section)
  └─ Click Analytics Link → Analytics Page
```

### User Journey 2: Deep Dive Single Article
```
Home
  └─ Click Article Card → Article Detail
      ├─ Read AI Summary
      ├─ Read Full Content
      ├─ Check Weather for cabang
      └─ Read Related Articles
```

### User Journey 3: Monitor Performance
```
Analytics
  ├─ View Daily Stats (default)
  ├─ Switch to Weekly → See trends
  ├─ Switch to Monthly → See patterns
  ├─ Check Charts → Analyze usage
  └─ Review Activity Logs → Detailed records
```

---

## 🚀 Import Statements

### Home.tsx
```typescript
import { useState, useEffect, useRef } from "react"
import { useLocation } from "react-router-dom"
import { mockArticles } from "@/constants/mockArticles"
import { cabangList } from "@/constants/cabang"
import { categories } from "@/constants/categories"
import { ArticleCard } from "@/components/articles/ArticleCard"
import { TopArticleCard } from "@/components/articles/TopArticleCard"
import { WeatherWidget } from "@/components/WeatherWidget"
import { WeatherDashboard } from "@/components/weatherDashboard"
import { ScrollToTopButton } from "@/components/ScrollToTopButton"
```

### ArticleDetail.tsx
```typescript
import { useParams, useNavigate } from "react-router-dom"
import { useEffect } from "react"
import { mockArticles } from "@/constants/mockArticles"
import { WeatherWidget } from "@/components/WeatherWidget"
import { ArticleCard } from "@/components/articles/ArticleCard"
import { ScrollToTopButton } from "@/components/ScrollToTopButton"
```

### Analytics.tsx
```typescript
import { useState, useMemo } from "react"
import {
  LineChart, Line, BarChart, Bar, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer
} from "recharts"
import { StatCard } from "@/components/analytics/statCard"
import { ActivityLogTable } from "@/components/analytics/ActivityLogTable"
import { FullActivityLog } from "@/components/analytics/FullActivityLog"
import { ScrollToTopButton } from "@/components/ScrollToTopButton"
import { generateMockTokenUsage, mockActivityLogs, allActivityLogs } from "@/constants/mockAnalytics"
import type { TimeRange, UsageStats } from "@/types/analytics"
```

---

## 🔧 Common Functions & Patterns

### Filter Articles (Home)
```typescript
const filteredArticles = mockArticles.filter((article) => {
  const matchCabang = selectedCabang === "Semua Cabang" || article.cabang === selectedCabang
  const matchCategory = selectedCategories.length === 0 || selectedCategories.includes(article.category)
  const matchSearch = searchQuery === "" || 
    article.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    // ... more conditions
  return matchCabang && matchCategory && matchSearch
})
```

### Find Article (ArticleDetail)
```typescript
const article = mockArticles.find((a) => a.slug === slug)
if (!article) {
  return <div>Artikel tidak ditemukan</div>
}
```

### Pagination (Home)
```typescript
const totalPages = Math.max(1, Math.ceil(totalItems / ITEMS_PER_PAGE))
const safePage = Math.min(currentPage, totalPages)
const startIndex = (safePage - 1) * ITEMS_PER_PAGE
const paginatedArticles = filteredArticles.slice(startIndex, startIndex + ITEMS_PER_PAGE)
```

### Date Formatting
```typescript
// Standard format
new Date(article.publishedAt).toLocaleDateString("id-ID", {
  weekday: "long",
  year: "numeric",
  month: "long",
  day: "numeric"
})
// Output: "Rabu, 12 Februari 2026"
```

### Number Formatting
```typescript
// Locale number
stats.totalTokens.toLocaleString()      // "2,450,000"
stats.totalCost.toFixed(2)              // "$1,234.50"
```

---

## 📱 Responsive Behavior

### Mobile Layout (default)
- Articles: 1 column
- Stats: 1 column
- Charts: Stacked vertically
- Navigation: Hamburger or collapse

### Tablet Layout (md: 768px)
- Articles: 2 columns
- Stats: 2 columns
- Charts: 2 columns top, 1 full below
- Navigation: Horizontal

### Desktop Layout (lg: 1024px)
- Articles: 3 columns
- Stats: 4 columns
- Charts: 2 columns top, 1 full below
- Navigation: Full horizontal

### Large Desktop (xl: 1280px)
- Articles: Can be 5 columns (for TOP 5)
- Max-width containers: Constrain to readability
- Charts: Full width with better spacing

---

## ⚡ Performance Checklist

### Implemented
✓ useMemo for expensive calculations (Analytics)
✓ Pagination to limit DOM elements (Home - 6/page)
✓ Responsive images with proper sizing
✓ Event delegation for card clicks
✓ Efficient filter logic (array methods)

### Potential Improvements
- Virtual scrolling for large article lists
- Image lazy loading
- Code splitting per page
- API call caching (currently using mock data)
- Debounce search input
- Memoize component props

---

## 🎯 Testing Scenarios

### Home Page Testing
```
□ Filter by cabang
□ Filter by multiple categories
□ Search functionality (title, summary, category, cabang)
□ Clear search
□ Paginate through results
□ Weather widget loads
□ Weather dashboard loads
□ Click article → Navigate to detail
□ Reset all filters
□ Empty state when no results
□ Mobile responsive layout
```

### Article Detail Testing
```
□ Slug exists → Show full article
□ Slug not found → Show error
□ Content renders correctly (paragraphs + sections)
□ Related articles show (3 max, same cabang)
□ Weather widget loads
□ Back button → Navigate to home with scroll state
□ Scroll to top on load
□ Scroll to top on slug change
□ Mobile responsive layout
```

### Analytics Testing
```
□ Daily view loads (30 days)
□ Weekly view aggregates data
□ Monthly view aggregates data
□ Yearly view aggregates data
□ Charts render correctly
□ Stat cards calculate correctly
□ Trend indicators show
□ Activity logs display
□ Time range selector works
□ Mobile responsive layout
□ No errors with empty data
```

---

## 📌 Browser Compatibility

### Tested/Required
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

### Features Used
- CSS Grid & Flexbox
- Responsive Images
- Modern ES6+ JavaScript
- React Hooks
- React Router v6
- Recharts (D3.js compatible)
- LocalStorage (if applicable)

### Polyfills (if needed)
- Array methods (.includes, .find, .filter, .reduce)
- Object methods (.Object.entries)
- Promise (for async operations)

---

## 🚨 Known Issues & Workarounds

### Mock Data Limitations
- Data doesn't persist after refresh
- No real-time updates
- Limited data volume for testing pagination

### Potential Issues
```
1. Search is case-insensitive but full-text
   Workaround: Trim and normalize input

2. Pagination doesn't remember position
   Workaround: Auto-scroll to articles section

3. Related articles might be empty
   Workaround: Handled with fallback message

4. Browser back button bypasses navigation state
   → Regular browser navigation works separately
```

---

## 📚 File Organization

```
Frontend/artikel/src/
├── pages/
│   ├── Home.tsx          ← Article listing
│   ├── ArticleDetail.tsx ← Article reader
│   ├── Analytics.tsx     ← Dashboard
│   ├── NotFound.tsx      ← 404 page
│   └── ...
├── components/
│   ├── articles/
│   │   ├── ArticleCard.tsx
│   │   └── TopArticleCard.tsx
│   ├── analytics/
│   │   ├── StatCard.tsx
│   │   ├── ActivityLogTable.tsx
│   │   └── FullActivityLog.tsx
│   ├── WeatherWidget.tsx
│   ├── weatherDashboard.tsx
│   ├── ScrollToTopButton.tsx
│   ├── layout/
│   └── shared/
├── constants/
│   ├── mockArticles.ts
│   ├── cabang.ts
│   ├── categories.ts
│   ├── mockAnalytics.ts
│   └── ...
├── services/
│   └── weatherService.ts
├── types/
│   ├── Article.ts
│   ├── Analytics.ts
│   └── Weather.ts
└── ...
```

---

## 📞 Quick Debugging Guide

### Component Not Rendering
```typescript
// Check:
1. Props passed correctly? → console.log(props)
2. Conditional rendering logic? → Check return statement
3. State initialized? → Check useState default value
4. Import correct component? → Check @/ alias
```

### Filter Not Working
```typescript
// Check:
1. Filter logic correct? → Log filteredArticles
2. State updated? → Check setState calls
3. Dependency array? → Check useEffect dependencies
4. Case sensitivity? → Check .toLowerCase()
```

### Navigation Not Working
```typescript
// Check:
1. Router setup? → Check routes in App.tsx
2. Path correct? → Check useParams path
3. Navigate called? → Check navigate() calls
4. Link href correct? → Check Link to prop
```

### Performance Issues
```typescript
// Check:
1. Unnecessary re-renders? → Check React DevTools Profiler
2. Large datasets? → Implement pagination/virtualization
3. Custom hooks? → Memoize expensive calculations
4. Image sizes? → Optimize image dimensions
```

