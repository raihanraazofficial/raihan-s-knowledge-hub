INSERT INTO public.blog_posts (
  title,
  slug,
  content,
  excerpt,
  status,
  is_featured,
  category_id,
  meta_title,
  meta_description,
  reading_time,
  published_at
) VALUES (
  '📚 Complete Markdown Syntax Guide & Test Post',
  'complete-markdown-syntax-guide-test',
  '# 📚 Complete Markdown Syntax Guide

Welcome to this comprehensive test post that demonstrates **all supported markdown syntax** in our blog system!

---

## 🎯 Basic Text Formatting

Here are the basic text formatting options:

- **Bold text** using double asterisks
- *Italic text* using single asterisks
- ~~Strikethrough~~ using double tildes
- `Inline code` using backticks
- ***Bold and italic*** combined

---

## 📋 Lists

### Unordered List
- First item
- Second item
  - Nested item 1
  - Nested item 2
- Third item

### Ordered List
1. First step
2. Second step
3. Third step

### Task List
- [x] Completed task
- [x] Another completed task
- [ ] Pending task
- [ ] Future task

---

## 📊 Tables

| Feature | Status | Priority |
|---------|--------|----------|
| Markdown Support | ✅ Complete | High |
| Math Equations | ✅ Complete | Medium |
| Code Highlighting | ✅ Complete | High |
| Video Embeds | ✅ Complete | Medium |

---

## 💻 Code Blocks

### Python Example
```python
import numpy as np
import matplotlib.pyplot as plt

def power_flow_analysis(bus_data, line_data):
    """
    Newton-Raphson Power Flow Analysis
    """
    V = np.ones(len(bus_data), dtype=complex)
    for iteration in range(max_iter):
        mismatch = calculate_mismatch(V, bus_data)
        if np.max(np.abs(mismatch)) < tolerance:
            break
    return V

# Run analysis
results = power_flow_analysis(buses, lines)
print(f"Converged in {iteration} iterations")
```

### JavaScript Example
```javascript
const fetchCourseData = async (courseId) => {
  const response = await supabase
    .from("courses")
    .select("*")
    .eq("id", courseId)
    .single();
  
  return response.data;
};
```

### Bash Example
```bash
# Install dependencies
npm install
# Run development server
npm run dev
```

---

## 📐 Mathematical Equations

### Inline Math
The quadratic formula is $x = \frac{-b \pm \sqrt{b^2-4ac}}{2a}$ which solves $ax^2 + bx + c = 0$.

### Block Math (Power System Equations)

$$P_i = \sum_{j=1}^{n} |V_i||V_j||Y_{ij}|\cos(\theta_{ij} - \delta_i + \delta_j)$$

$$Q_i = \sum_{j=1}^{n} |V_i||V_j||Y_{ij}|\sin(\theta_{ij} - \delta_i + \delta_j)$$

### Newton-Raphson Jacobian Matrix

$$\begin{bmatrix} \Delta P \\ \Delta Q \end{bmatrix} = \begin{bmatrix} J_1 & J_2 \\ J_3 & J_4 \end{bmatrix} \begin{bmatrix} \Delta \delta \\ \Delta |V| \end{bmatrix}$$

---

## 💬 Blockquotes

> "The future of power systems lies at the intersection of artificial intelligence and sustainable energy."
> 
> — Raihan Uddin Raaz

### Nested Blockquote
> Level 1 quote
>> Level 2 nested quote
>>> Level 3 deeply nested quote

---

## 🔗 Links and References

- [Visit BRAC University](https://www.bracu.ac.bd/)
- [DIgSILENT PowerFactory](https://www.digsilent.de/)
- [IEEE Power & Energy Society](https://www.ieee-pes.org/)

---

## 🖼️ Images

![Power System Analysis](https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?w=800)

*Caption: Modern power grid infrastructure*

---

## 📢 Callouts and Alerts

:::info
**Information:** This is an informational callout for general notes.
:::

:::tip
**Pro Tip:** Use DIgSILENT PowerFactory for accurate power flow analysis!
:::

:::warning
**Warning:** Always verify your bus data before running simulations.
:::

:::danger
**Critical:** Never ignore convergence errors in Newton-Raphson iterations!
:::

---

## 🎨 Emojis and Special Characters

### Common Emojis
🚀 Rocket • ⭐ Star • ✅ Check • 🔥 Fire • 💡 Idea • 📝 Note • ⚡ Lightning • 🎓 Graduate

### Technical Symbols
→ Arrow • ≈ Approximately • ≠ Not Equal • ≤ Less Equal • ≥ Greater Equal • ∞ Infinity

---

## 📹 Video Embed

::video[https://www.youtube.com/watch?v=dQw4w9WgXcQ]

---

## 🌐 Custom Font (Bengali)

::font[bengali]{বাংলায় স্বাগতম! এটি একটি পরীক্ষামূলক টেক্সট।}

---

## 📑 Horizontal Rules

Above this line
***
Between lines
---
Below this line

---

## 🏁 Conclusion

This test post demonstrates all the markdown features available in our blog system:

1. ✅ **Basic formatting** (bold, italic, strikethrough)
2. ✅ **Lists** (ordered, unordered, task lists)
3. ✅ **Tables** with proper alignment
4. ✅ **Code blocks** with syntax highlighting
5. ✅ **Math equations** (inline and block)
6. ✅ **Blockquotes** (single and nested)
7. ✅ **Links and images**
8. ✅ **Callouts** (info, tip, warning, danger)
9. ✅ **Emojis** and special characters
10. ✅ **Video embeds**
11. ✅ **Custom fonts**

---

*Last updated: December 2024*

**Author:** Raihan Uddin Raaz  
**Tags:** #Markdown #Tutorial #Test #PowerSystems #AI',
  'A comprehensive guide testing all markdown syntax features including code blocks, math equations, tables, callouts, video embeds, and more.',
  'published',
  true,
  'b84777f1-6dbb-41d2-b0a5-533f04ca397f',
  'Complete Markdown Syntax Guide - Test All Features',
  'Comprehensive markdown test post demonstrating code highlighting, LaTeX math, tables, callouts, video embeds, custom fonts, and all formatting options.',
  8,
  now()
);