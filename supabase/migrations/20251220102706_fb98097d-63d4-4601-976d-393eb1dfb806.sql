UPDATE public.blog_posts 
SET content = '# 📚 Complete Markdown Syntax Guide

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

---

## 📐 Mathematical Equations

### Inline Math
The quadratic formula is $x = \frac{-b \pm \sqrt{b^2-4ac}}{2a}$ which solves $ax^2 + bx + c = 0$.

### Block Math (Power System Equations)

$$P_i = \sum_{j=1}^{n} |V_i||V_j||Y_{ij}|\cos(\theta_{ij} - \delta_i + \delta_j)$$

$$Q_i = \sum_{j=1}^{n} |V_i||V_j||Y_{ij}|\sin(\theta_{ij} - \delta_i + \delta_j)$$

---

## 💬 Blockquotes

> "The future of power systems lies at the intersection of artificial intelligence and sustainable energy."
> 
> — Raihan Uddin Raaz

---

## 🔗 Links and References

- [Visit BRAC University](https://www.bracu.ac.bd/)
- [DIgSILENT PowerFactory](https://www.digsilent.de/)
- [IEEE Power & Energy Society](https://www.ieee-pes.org/)

---

## 📢 Callouts and Alerts

:::info
This is an informational callout for general notes and important information.
:::

:::tip
Pro Tip: Use DIgSILENT PowerFactory for accurate power flow analysis!
:::

:::warning
Warning: Always verify your bus data before running simulations.
:::

:::danger
Critical: Never ignore convergence errors in Newton-Raphson iterations!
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

::font[noto-sans-bengali]{বাংলায় স্বাগতম! এটি একটি পরীক্ষামূলক টেক্সট।}

---

## 🏁 Conclusion

This test post demonstrates all the markdown features available in our blog system:

1. ✅ **Basic formatting** (bold, italic, strikethrough)
2. ✅ **Lists** (ordered, unordered, task lists)
3. ✅ **Tables** with proper alignment
4. ✅ **Code blocks** with syntax highlighting
5. ✅ **Math equations** (inline and block)
6. ✅ **Blockquotes**
7. ✅ **Links**
8. ✅ **Callouts** (info, tip, warning, danger)
9. ✅ **Emojis** and special characters
10. ✅ **Video embeds**
11. ✅ **Custom fonts**

---

*Last updated: December 2024*

**Author:** Raihan Uddin Raaz  
**Tags:** #Markdown #Tutorial #Test #PowerSystems #AI'
WHERE slug = 'complete-markdown-syntax-guide-test';