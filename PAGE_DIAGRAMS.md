# PAGE STRUCTURE DIAGRAMS

## 1. HOME PAGE LAYOUT DIAGRAM

```
┌─────────────────────────────────────────────────────────────┐
│                     TOP 5 ARTICLES                         │
│  ┌──┐ ┌──┐ ┌──┐ ┌──┐ ┌──┐                                  │
│  │#1│ │#2│ │#3│ │#4│ │#5│                                  │
│  └──┘ └──┘ └──┘ └──┘ └──┘                                  │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│  ARTIKEL TERBARU                                            │
├─────────────────────────────────────────────────────────────┤
│  ┌────────────────────────────────────────────────────────┐ │
│  │  Filter Cabang: [O Semua] [O Cabang1] [O Cabang2]...  │ │
│  │  ─────────────────────────────────────────────────────  │ │
│  │  Filter Kategori: [☑ Cat1] [☑ Cat2] [☑ Cat3]...      │ │
│  │  [Reset Filter Kategori]                            │ │
│  └────────────────────────────────────────────────────────┘ │
│                                                               │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  🌤️ Weather Widget (Selected Cabang)                   │ │
│  │  Temperature: 28°C | Humidity: 75%                     │ │
│  └────────────────────────────────────────────────────────┘ │
│                                                               │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  🔍 [Search artikel berdasarkan...] 🔎             │ │
│  │  Mencari: "keyword" [Clear]                          │ │
│  └────────────────────────────────────────────────────────┘ │
│                                                               │
│  Menampilkan 6 dari 24 artikel | Cabang: Jakarta | Kategori: Berita │
│                                                               │
│  ┌────────┐ ┌────────┐ ┌────────┐                           │
│  │Article │ │Article │ │Article │                           │
│  │  Card  │ │  Card  │ │  Card  │                           │
│  └────────┘ └────────┘ └────────┘                           │
│  ┌────────┐ ┌────────┐ ┌────────┐                           │
│  │Article │ │Article │ │Article │                           │
│  │  Card  │ │  Card  │ │  Card  │                           │
│  └────────┘ └────────┘ └────────┘                           │
│                                                               │
│  [◀ Prev] [1] [2] [3] [▶ Next]                            │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                   PRAKIRAAN CUACA                           │
│  (WeatherDashboard - All Branches)                          │
│                                                               │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐      │
│  │ Cabang 1 │ │ Cabang 2 │ │ Cabang 3 │ │ Cabang 4 │      │
│  │ 28°C 75% │ │ 26°C 80% │ │ 30°C 70% │ │ 25°C 65% │      │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘      │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. ARTICLE DETAIL PAGE LAYOUT DIAGRAM

```
┌─────────────────────────────────────────────────────────────┐
│  [◀ Kembali]                                                │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────────────────────────────────────┐│
│  │ CABANG      │ SUMBER           │ TANGGAL PUBLISH       ││
│  │ Jakarta     │ Prokal - Jakarta │ Rabu, 12 Feb 2026    ││
│  │ ───────────────────────────────────────────────────────││
│  │ [BERITA]    [JAKARTA]                                  ││
│  └─────────────────────────────────────────────────────────┘│
│                                                               │
│  ┌─────────────────────────────────────────────────────────┐│
│  │  ARTICLE TITLE - VERY LONG AND DESCRIPTIVE             ││
│  │  IKLAN TAHAP 3 DIMULAI MARET 2026                      ││
│  └─────────────────────────────────────────────────────────┘│
│                                                               │
│  ┌─────────────────────────────────────────────────────────┐│
│  │ Ringkasan AI                                            ││
│  │ Lorem ipsum dolor sit amet, consectetur adipiscing...  ││
│  │ ───────────────────────────────────────────────────────││
│  │ Model: gemini-pro    Diringkas: 12/02/2026            ││
│  └─────────────────────────────────────────────────────────┘│
│                                                               │
│  ┌─────────────────────────────────────────────────────────┐│
│  │ Paragraph 1: Lorem ipsum dolor sit amet...            ││
│  │                                                         ││
│  │ SECTION 1: Rincian Proyek Tahap 3                     ││
│  │   Fasilitas Kesehatan                                 ││
│  │   • Item 1                                            ││
│  │   • Item 2                                            ││
│  │                                                         ││
│  │   Fasilitas Pendidikan                               ││
│  │   • Item 1                                            ││
│  │   • Item 2                                            ││
│  │                                                         ││
│  │ SECTION 2: Target Penyelesaian                       ││
│  │   Paragraph 1...                                      ││
│  │   Paragraph 2...                                      ││
│  │                                                         ││
│  │ [... lebih banyak sections dan konten ...]           ││
│  └─────────────────────────────────────────────────────────┘│
│                                                               │
│  ┌─────────────────────────────────────────────────────────┐│
│  │ INFORMASI TERKAIT                                       ││
│  │ Cuaca terkini dan artikel lainnya dari Jakarta         ││
│  │                                                         ││
│  │ 🌤️ Prakiraan Cuaca - Jakarta                           ││
│  │ ┌──────────────────────────────────────────────────┐  ││
│  │ │ WeatherWidget (Jakarta)                          │  ││
│  │ │ 28°C, Lembab, Cuaca cerah                        │  ││
│  │ └──────────────────────────────────────────────────┘  ││
│  │                                                         ││
│  │ 📰 Artikel Terkait dari Jakarta                        ││
│  │ ┌─────────┐ ┌─────────┐ ┌─────────┐               ││
│  │ │Article  │ │Article  │ │Article  │               ││
│  │ │ Related │ │ Related │ │ Related │               ││
│  │ └─────────┘ └─────────┘ └─────────┘               ││
│  └─────────────────────────────────────────────────────────┘│
│                                                               │
│  ┌─────────────────────────────────────────────────────────┐│
│  │                [◀ Kembali]                             ││
│  └─────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────┘
```

---

## 3. ANALYTICS PAGE LAYOUT DIAGRAM

```
┌──────────────────────────────────────────────────────────────┐
│ ANALYTICS DASHBOARD                                          │
│ Monitoring penggunaan token AI dan aktivitas sistem          │
├──────────────────────────────────────────────────────────────┤
│ [Harian] [Mingguan] [Bulanan] [Tahunan]                     │
├──────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌────────────────┐ ┌────────────────┐ ┌────────────────┐  │
│  │ Total Tokens   │ │ Total Cost     │ │ Total Requests │  │
│  │ 2,450,000      │ │ $1,234.50      │ │ 45,230         │  │
│  │ ↑ 12.5%        │ │ ↓ 8.3%         │ │ ↑ 15.7%        │  │
│  └────────────────┘ └────────────────┘ └────────────────┘  │
│  ┌────────────────┐                                          │
│  │ Avg Tokens/Req │                                          │
│  │ 54.2           │                                          │
│  │                │                                          │
│  └────────────────┘                                          │
│                                                               │
├──────────────────────────────────────────────────────────────┤
│  PENGGUNAAN TOKEN          │  BIAYA API                       │
│  ┌──────────────────────┐  │  ┌──────────────────────┐       │
│  │  Line Chart          │  │  │   Bar Chart          │       │
│  │  (Trend token usage) │  │  │   (Cost per period)  │       │
│  │  ▲                   │  │  │   █                  │       │
│  │  │  ╱╲   ╱╲         │  │  │   █ █     █          │       │
│  │  │ ╱  ╲ ╱  ╲        │  │  │   █ █  █  █  █       │       │
│  │  └─────────────────→ │  │  └──────────────────────┘       │
│  └──────────────────────┘  │                                 │
│                                                               │
│  JUMLAH REQUEST API                                          │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  Area Chart (Fill gradient)                            │ │
│  │  ╱╲        ╱╲╲                                         │ │
│  │ ╱  ╲╱╲    ╱   ╲╲    ╱╲                                │ │
│  │╱     ╲╱╲═╱     ╲╲══╱  ╲                               │ │
│  └────────────────────────────────────────────────────────┘ │
│                                                               │
├──────────────────────────────────────────────────────────────┤
│  RECENT ACTIVITY LOG                                         │
│  ┌─────────────────────────────────────────────────────────┐│
│  │ Time     │ Event            │ Tokens │ Cost  │ Status   ││
│  │ 10:45    │ API Call #12345  │ 500    │ $0.15│ Success ││
│  │ 10:42    │ API Call #12344  │ 1200   │ $0.35│ Success ││
│  │ 10:40    │ API Call #12343  │ 800    │ $0.24│ Failed  ││
│  │ [Show More...]                                          ││
│  └─────────────────────────────────────────────────────────┘│
│                                                               │
│  FULL ACTIVITY LOG                                           │
│  ┌─────────────────────────────────────────────────────────┐│
│  │ [All logs with pagination/infinite scroll]             ││
│  │ Time     │ Event            │ Tokens │ Cost  │ Status   ││
│  │ 10:45    │ API Call #12345  │ 500    │ $0.15│ Success ││
│  │ 10:42    │ API Call #12344  │ 1200   │ $0.35│ Success ││
│  │ 10:40    │ API Call #12343  │ 800    │ $0.24│ Failed  ││
│  │ 10:35    │ API Call #12342  │ 2100   │ $0.63│ Success ││
│  │ [... more rows ...]                                    ││
│  └─────────────────────────────────────────────────────────┘│
└──────────────────────────────────────────────────────────────┘
```

---

## 4. STATE FLOW DIAGRAM

### Home Page State Flow
```
    ┌─────────────────────────────────┐
    │    Initial State                │
    │ selectedCabang = "Semua Cabang" │
    │ selectedCategories = []         │
    │ searchQuery = ""                │
    │ currentPage = 1                 │
    └────────┬────────────────────────┘
             │
             ├──→ Filter Cabang Selected
             │    ├──→ setSelectedCabang(cabang)
             │    ├──→ setCurrentPage(1)
             │    └──→ filteredArticles recalculated
             │
             ├──→ Toggle Category
             │    ├──→ setSelectedCategories([...])
             │    ├──→ setCurrentPage(1)
             │    └──→ filteredArticles recalculated
             │
             ├──→ Search Input Change
             │    ├──→ setSearchQuery(value)
             │    ├──→ setCurrentPage(1)
             │    └──→ filteredArticles recalculated
             │
             └──→ Pagination
                  ├──→ handlePageChange(page)
                  ├──→ setCurrentPage(page)
                  └──→ Scroll to articlesRef
```

### Article Detail Page State Flow
```
    ┌──────────────────────────────────┐
    │  useParams<{slug: string}>       │
    │  useNavigate()                   │
    │  useLocation()                   │
    └────────┬─────────────────────────┘
             │
             ├──→ useEffect([slug])
             │    └──→ window.scrollTo(0,0)
             │
             ├──→ Find article in mockArticles
             │    ├──→ Found
             │    │   └──→ Render full page
             │    └──→ Not Found
             │        └──→ Show error message
             │
             └──→ Related Articles
                  ├──→ Filter: same cabang
                  ├──→ Exclude: current article
                  └──→ Take: slice(0,3)
```

### Analytics Page State Flow
```
    ┌─────────────────────────────────────────┐
    │  Initial State                          │
    │  timeRange = "daily"                    │
    │  allData = useMemo(generateMockTokenUsage) │
    └────────┬────────────────────────────────┘
             │
             ├──→ Set Time Range → setTimeRange(range)
             │    │
             │    ├──→ daily: last 30 days
             │    ├──→ weekly: last 90 days (aggregated by week)
             │    ├──→ monthly: last 12 months (aggregated by month)
             │    └──→ yearly: all data (aggregated by year)
             │
             ├──→ useMemo calculates filteredData
             │    ├──→ Filter by date range
             │    └──→ Aggregate if needed
             │
             └──→ useMemo calculates stats
                  ├──→ totalTokens = sum
                  ├──→ totalCost = sum
                  ├──→ totalRequests = sum
                  └──→ avgTokensPerRequest = totalTokens/totalRequests
```

---

## 5. DATA FILTERING ALGORITHM (Home Page)

```
filteredArticles = mockArticles.filter(article => {
  ✓ Cabang Match:
    - selectedCabang === "Semua Cabang" OR
    - article.cabang === selectedCabang

  ✓ Category Match:
    - selectedCategories.length === 0 OR
    - selectedCategories.includes(article.category)

  ✓ Search Match:
    - searchQuery === "" OR
    - article.title.toLowerCase().includes(searchQuery) OR
    - article.summary.toLowerCase().includes(searchQuery) OR
    - article.category.toLowerCase().includes(searchQuery) OR
    - article.cabang.toLowerCase().includes(searchQuery)

  Return: SEMUA kondisi harus true
})
```

---

## 6. TIME RANGE AGGREGATION (Analytics Page)

### Daily → Weekly
```
Input: 90 days of daily data
├─ Group by 7-item chunks (weeks)
└─ Aggregate: sum(tokens), sum(cost), sum(requests)
Output: ~13 weeks of data
```

### Daily → Monthly
```
Input: 365 days of daily data
├─ Group by month (using toLocaleDateString("id-ID", {year, month}))
├─ Aggregate: sum(tokens), sum(cost), sum(requests)
└─ Keep in chronological order
Output: 12 months of data
```

### Daily → Yearly
```
Input: All data
├─ Group by year (using getFullYear())
├─ Aggregate: sum(tokens), sum(cost), sum(requests)
└─ Keep in chronological order
Output: All years of data
```

---

## 7. RESPONSIVE BREAKPOINTS USED

```
Tailwind Breakpoints:
- (default/mobile): < 640px
- sm: ≥ 640px
- md: ≥ 768px  ← Most common
- lg: ≥ 1024px
- xl: ≥ 1280px

Common Patterns in This App:

Grid Layouts:
└─ grid-cols-1                     (mobile)
   md:grid-cols-2                  (tablet)
   lg:grid-cols-3                  (desktop)
   xl:grid-cols-5                  (large desktop)

Flex Layouts:
└─ flex-wrap                       (wrap on mobile)
   md:flex-nowrap                  (no wrap on larger)

Padding:
└─ px-4                            (mobile)
   sm:px-6                         (tablet)
   lg:px-8                         (desktop)

Text Size:
└─ text-2xl                        (mobile)
   md:text-3xl                     (tablet)
   lg:text-4xl                     (desktop)
```

---

## 8. COMPONENT COMMUNICATION

```
App Router
├── Home
│   │
│   ├─ useState: 4 states
│   ├─ useLocation: track state
│   ├─ useRef: articlesRef for scroll
│   │
│   └─ Child Components (props passing):
│       ├─ ArticleCard ← article prop
│       ├─ TopArticleCard ← number, title, cabang props
│       └─ WeatherWidget ← cityName prop
│
├── ArticleDetail
│   │
│   ├─ useParams: get slug
│   ├─ useNavigate: navigation
│   ├─ useEffect: auto scroll
│   │
│   └─ Child Components:
│       ├─ WeatherWidget ← cityName prop
│       ├─ ArticleCard ← article prop (related articles)
│       └─ ScrollToTopButton (no props)
│
└── Analytics
    │
    ├─ useState: timeRange
    ├─ useMemo: 2 memoized values
    │
    └─ Child Components:
        ├─ StatCard ← title, value, subtitle, icon, trend props
        ├─ ActivityLogTable ← logs prop
        ├─ FullActivityLog ← logs prop
        └─ Charts (Recharts) ← data prop
```

---

## 9. ERROR HANDLING & EDGE CASES

### Home Page
```
✓ No articles found
  └─ Display: "Tidak ada artikel yang sesuai..."
     Show: Reset button

✓ Pagination edge cases
  └─ safePage = Math.min(currentPage, totalPages)
  └─ totalPages = Math.max(1, Math.ceil(total/ITEMS_PER_PAGE))
  └─ Disable buttons when at boundary
```

### Article Detail Page
```
✓ Slug not found
  └─ Display: "Artikel tidak ditemukan"
     Show: Back button to home

✓ No related articles
  └─ Display: "Belum ada artikel lain dari [Cabang]"
```

### Analytics Page
```
✓ Empty data
  └─ Charts show empty state
  └─ Stats show 0 values

✓ Division by zero
  └─ avgTokensPerRequest = totalRequests > 0 ? ... : 0
```

---

## 10. PERFORMANCE OPTIMIZATIONS

```
Home Page:
├─ ITEMS_PER_PAGE = 6 (limit rendered items)
├─ mockArticles.slice(0, 5) for TOP 5 (pre-computed)
└─ Standard state updates (no optimization needed for mock data)

Article Detail Page:
├─ fullContent defined in component (static)
├─ relatedArticles filtered once per article change
└─ No major performance concerns for detail view

Analytics Page:
├─ useMemo for allData generation
├─ useMemo for filteredData calculation
├─ useMemo for stats calculation
├─ CustomTooltip moved outside (avoid recreation)
├─ Lazy aggregation for weekly/monthly/yearly
└─ Charts use ResponsiveContainer (responsive rendering)
```

