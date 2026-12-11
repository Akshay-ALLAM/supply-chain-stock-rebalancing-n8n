# How the Calculation Works

1. **Demand.** Average daily sales per store and product over the last `window_days` (default 14 days).
2. **Days of stock.** `quantity / average daily sales`.
3. **Classification.** Products have a speed class (FAST, MEDIUM, SLOW). Each class has its own thresholds in the `Settings` tab. Less stock than the low threshold = SHORTAGE, more than the high threshold = SURPLUS.
4. **Ghost stock.** If the system shows stock and sales are expected but nothing sold, the line is flagged GHOST_SUSPECT and a recount is requested instead of moving stock that may not exist.
5. **Transfer candidates.** For each shortage, every store with surplus is tested as a source. Quantities are rounded to full cartons (`pack_size`).
6. **Value.** `benefit = units that would otherwise be lost x margin x lost_sale_rate`.
7. **Van cost.** `vans = ceil(volume / van_capacity)`. `cost = vans x (fixed cost + cost per km x distance)`. Lines on the same route share vans.
8. **Decision.** A transfer is kept only if `benefit - cost > 0`. Routes that do not pay for themselves are dropped.
9. **Leftovers.** Unmoved surplus becomes a PROMOTION suggestion (10 / 20 / 30 percent). Unmet shortage becomes a REORDER.
