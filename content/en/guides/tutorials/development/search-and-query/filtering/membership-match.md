---
title: "Membership Match | Cloud"
slug: /membership-match
beta: PUBLIC
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Filter entities against large member sets using compact Bloom filters or exact Roaring bitmaps, with syntax, SDK request patterns, delete semantics, and operational limits. | Cloud"
type: origin
displayed_sidebar: default
token: shared-membership-match
sidebar_label: "Membership Match"
sidebar_position: 10
custom_edit_url: "https://github.com/milvus-io/milvus-docs/edit/v3.0.x/site/en/userGuide/search-query-get/boolean/membership-match.md"

---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Membership Match

## Overview\{#overview}

Membership-match filters entities by testing whether a scalar field value belongs to a caller-provided set. The client builds a compact binary membership-filter blob and passes it as an expression template value.

It replaces large `IN [...]` lists. An `IN` filter serializes every member into the request, so sufficiently large member sets can exceed the proxy gRPC receive limit. With `membership_match`, the proxy validates the blob and embeds it into the query plan without rebuilding a member list.

![Membership Match workflow: the client builds a reusable blob, the proxy validates it, and QueryNodes evaluate it.](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/5a9fedf816fa322ae154f07a5486825aa8661c6990848cbf7b86e81166d89806.jpg)

The diagram shows the fixed division of labor. The client builds the blob once and reuses it across requests; the proxy validates the envelope and size limits and embeds the blob into the query plan verbatim; and QueryNodes evaluate the plan against raw data or an index.

The operator has two encodings with different correctness guarantees:

- **Bloom** (`type=bloom`): Approximate membership. False positives are possible; false negatives are not expected from a valid filter. Typical use: high-volume audience or exclusion filters where occasional false positives are acceptable.
- **Roaring** (`type=roaring`): Exact membership for integer values. Typical use: ACLs, tenant visibility, compliance filters, and delete-by-ID-set operations.

Do not use **Bloom** membership for authorization decisions or destructive deletes. A false positive can expose an entity or delete an entity that is not in the intended set.

### Operational checklist\{#operational-checklist}

- Confirm the target field type and build the blob from that same value domain.
- Select Bloom only when false positives are acceptable.
- Select Roaring for ACL, compliance, tenant isolation, and delete operations.
- Build large blobs once and reuse them; do not rebuild them inside every request.
- Budget blob size in serialized bytes, not member count.
- On a mixed-version cluster, finish the rolling upgrade, proxies first, before enabling `membership_match`.
- Test the expression against a non-production collection before enabling a destructive workflow.

## Expression syntax\{#expression-syntax}

```text
membership_match(<field>, {<template>}, type=bloom)
membership_match(<field>, {<template>}, type=roaring)
membership_match(<field>, {<template>})
not membership_match(<field>, {<template>}, type=bloom)
```

The second argument is a template placeholder. The SDK supplies the placeholder value as protobuf `bytes` containing the client-built filter blob. Keep the `type` explicit in production expressions so the intended correctness contract is visible in code and logs.

The `type` argument is optional. Every blob carries a self-describing magic header, `MBF1` for Bloom and `MRB1` for Roaring, and the server sniffs the header when `type` is omitted. An explicit `type` that conflicts with the blob header is rejected as a request error, and unknown or truncated headers result in a fail-closed state.

## Choose the encoding\{#choose-the-encoding}

Use Bloom when a false positive is acceptable. Bloom accepts signed integer fields (**INT8**/**16**/**32**/**64**), **VARCHAR** fields, and **JSON** paths. A Bloom filter is not an exact allow-list.

`fpr` (false-positive rate) is the probability that a Bloom filter reports a value as a member when the value was never inserted: `fpr=0.005` means roughly one non-member value in 200 is wrongly reported as present. A lower fpr produces a larger blob.

Use **Roaring** when every match must be exact. **Roaring** accepts signed integer fields only; members are sign-extended to **INT64** before serialization, so an INT8 -1 and an INT64 -1 are the same member. Do not use it for UUID or other string fields.

| Dimension | Bloom (type=bloom) | Roaring (type=roaring) |
|-|-|-|
| Precision | Approximate; false positives possible; no false negatives | Exact; no false positives and no false negatives |
| Fields | INT8/16/32/64, VARCHAR, JSON paths | Signed INT8/16/32/64 only |
| Blob size | Member count and FPR; about 11 bits per member at FPR 0.005; power-of-two body | Value distribution; dense sets compress to far smaller sizes; random 64-bit values hit the 262,144 high-container cap |
| Delete | Rejected at parse time | Allowed |
| Typical use | Audience and exclusion filters | ACL, compliance, tenant isolation, delete by ID set |

**JSON** paths are strictly typed, row by row: a **JSON** string is probed as a **VARCHAR** value, a **JSON** integer as an **INT64** value, and a **JSON** double never matches an integer member, unlike the exact `IN`, where 5.0 equals 5. If your writers float-encode integers, normalize them on write or use a typed scalar field.

For either encoding, build the member set from the same value domain as the target field. Do not build a Bloom filter from the string `"10086"` and apply it to an `INT64` field. The blob header records the inserted value domains, and a wrong-domain blob is rejected by the proxy with a parameter error instead of silently matching nothing. Reuse a built blob across requests rather than rebuilding it for each query.

For sets of a few thousand members or fewer, plain `IN` remains the simplest option. The server does not choose between **IN**, **Bloom**, and **Roaring**. Selecting the encoding is the caller's responsibility.

To choose an encoding:

1. Determine whether the workload tolerates false positives. If it does not, **Bloom** is never an option.
2. For exact membership, use **Roaring** with a signed integer field. Dense or clustered values compress to the smallest blobs.
3. Check the size limits. Uniformly random 64-bit values may exceed the 262,144 high-container cap or the size limits. If they do, use a traditional **IN** list that fits the request limits.
4. For exact membership on non-integer fields, use **IN**. There is no exact membership encoding for these fields.

Membership-match is not available over the RESTful HTTP API. HTTP expression template parameters accept only bool, number, string, and array values; there is no binary `bytes` type for the blob. Use a gRPC-based SDK to pass membership blobs.

## SDK request patterns\{#sdk-request-patterns}

The following snippets focus on building membership blobs and passing them as filter template parameters. They assume that the collections and fields already exist and are loaded, the SDK clients are connected, and query vectors, member lists, and other referenced variables are defined. Collection setup and complete application scaffolding are omitted.

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"NodeJS","value":"javascript"}]}>
<TabItem value='python'>

```python
from pymilvus import MilvusClient, build_bloom_filter, build_roaring_bitmap

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT")
bloom_blob = build_bloom_filter(["creator-a", "creator-b"], fpr=0.005)
client.search(collection_name="posts", data=[query_vector], anns_field="embedding", limit=10,
              filter="membership_match(creator_id, {members}, type=bloom)",
              filter_params={"members": bloom_blob})

roaring_blob = build_roaring_bitmap([1001, 1002, 1003])
client.query(collection_name="docs", filter="membership_match(user_id, {members}, type=roaring)",
             filter_params={"members": roaring_blob}, output_fields=["user_id", "title"])
```

</TabItem>

<TabItem value='java'>

```java
byte[] bloomBlob = BloomFilterUtils.buildBloomFilter(userIds, BloomFilterUtils.DEFAULT_FPR);
QueryReq request = QueryReq.builder().collectionName("docs")
    .filter("membership_match(user_id, {members}, type=bloom)")
    .filterTemplateValues(Collections.singletonMap("members", bloomBlob)).build();
byte[] roaringBlob = RoaringBitmapUtils.buildRoaringBitmap(userIds);
```

</TabItem>

<TabItem value='go'>

```go
bloomBlob, err := milvusclient.NewBloomFilterBlob([]int64{1001, 1002}, fpr)
if err != nil { return err }
search := milvusclient.NewSearchOption("posts", topK, vectors).
    WithFilter("membership_match(creator_id, {members}, type=bloom)").
    WithTemplateParam("members", bloomBlob)

roaringBlob, err := milvusclient.NewRoaringBitmapBlob([]int64{1001, 1002})
if err != nil { return err }
query := milvusclient.NewQueryOption("docs").
    WithFilter("membership_match(user_id, {members}, type=roaring)").
    WithTemplateParam("members", roaringBlob)
```

</TabItem>

<TabItem value='javascript'>

```javascript
const bloomBlob = buildBloomFilter(userIds);
await client.query({ collection_name: 'docs',
  filter: 'membership_match(user_id, {members}, type=bloom)',
  exprValues: { members: bloomBlob } });
const roaringBlob = buildRoaringBitmap(integerIds);
```

</TabItem>

</Tabs>

## Delete with Roaring\{#delete-with-roaring}

Use an exact **Roaring** blob when deleting entities selected by an external integer-ID set. Review the member set and collection field type before issuing the delete. Do not use Bloom: approximate membership is not a safe delete predicate, and Bloom forms are rejected in Delete expressions at parse time.

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"NodeJS","value":"javascript"}]}>
<TabItem value='python'>

```python
roaring_blob = build_roaring_bitmap([1001, 1002, 1003])
client.delete(collection_name="docs", filter="membership_match(id, {members}, type=roaring)",
              filter_params={"members": roaring_blob})
```

</TabItem>

<TabItem value='java'>

```java
byte[] roaringBlob = RoaringBitmapUtils.buildRoaringBitmap(userIds);
DeleteReq request = DeleteReq.builder().collectionName("docs")
    .filter("membership_match(id, {members}, type=roaring)")
    .filterTemplateValues(Collections.singletonMap("members", roaringBlob)).build();
```

</TabItem>

<TabItem value='go'>

```go
roaringBlob, err := milvusclient.NewRoaringBitmapBlob([]int64{1001, 1002, 1003})
if err != nil { return err }
_, err = client.Delete(ctx, milvusclient.NewDeleteOption("docs").
    WithExpr("membership_match(id, {members}, type=roaring)").
    WithTemplateParam("members", roaringBlob))
```

</TabItem>

<TabItem value='javascript'>

```javascript
const roaringBlob = buildRoaringBitmap(integerIds);
await client.delete({ collection_name: 'docs',
  filter: 'membership_match(id, {members}, type=roaring)',
  exprValues: { members: roaringBlob } });
```

</TabItem>

</Tabs>

Delete semantics follow exact, three-valued matching:

| Field value | membership_match(...) | not membership_match(...) |
|-|-|-|
| NULL | no match (NULL) | no match (NULL) |
| in member set | match | no match |
| outside the set | no match | match |

The table reads row by row: a Delete with `membership_match` removes the in-set entities, a Delete with `not membership_match` removes the outside-set entities, and NULL entities survive both polarities.

- Entities with a NULL field value are never deleted, under either polarity.
- An empty bitmap deletes nothing. `not membership_match(<field>, {<empty>}, type=roaring)` deletes every entity with a non-NULL field value, the exact complement, which may be a large set by design.
- `not membership_match` is the exact complement of the member set over non-NULL entities, not an approximation.

On sealed segments loaded index-only, without raw scalar data, evaluation uses a bounded reverse lookup when the index supports it. When neither raw field data nor a qualifying index is available, the request fails with `FieldNotLoaded` instead of returning unfiltered entities.