## Global mmap strategy

The following table lists the global mmap strategy for clusters from different tiers.

| Mmap Target | Performance-optimized (Dedicated) | Capacity-optimized (Dedicated) | Tiered-storage (Dedicated) | Free / Serverless (SaaS only) |
| --- | --- | --- | --- | --- |
| Scalar field raw data | Disabled & Changeable | Enabled & Changeable | Enabled & Unchangeable | Enabled & Unchangeable |
| Scalar field index | Disabled & Changeable | Enabled & Changeable | Enabled & Unchangeable | Enabled & Unchangeable |
| Vector field raw data | Enabled & Changeable | Enabled & Changeable | Enabled & Unchangeable | Enabled & Unchangeable |
| Vector field index | Disabled & Unchangeable | Disabled & Unchangeable | Enabled & Unchangeable | Enabled & Unchangeable |

<div class="alert note">

When migrating or restoring data between source and target clusters that have different plans, the mmap settings of the source collection will not be migrated to the target cluster. Reconfigure the mmap settings on the target cluster as needed.

</div>

## Collection-specific mmap settings
