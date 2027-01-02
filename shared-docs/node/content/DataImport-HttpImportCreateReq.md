# HttpImportCreateReq

This interface defines the request body for `createImportJobs()`.

```typescript
interface HttpImportCreateReq
```

**FIELDS:**

- **collectionName** (*string*) -

    **[REQUIRED]**

    Specifies the target collection name.

- **files** (*string[][]*) -

    **[REQUIRED]**

    Specifies file groups to import.

- **dbName** (*string*) -

    Specifies the database name.

- **options** (*object*) -

    Specifies import options.

- **projectId** (*string*) -

    **[Zilliz Cloud only]**

    Specifies the Zilliz Cloud project ID.

- **regionId** (*string*) -

    **[Zilliz Cloud only]**

    Specifies the Zilliz Cloud region ID.

## Example\{#example}

```javascript
const request = {
    collectionName: 'book_embeddings',
    files: [['s3://bucket/book_embeddings/part-0001.parquet']],
    options: { timeout: '600s' },
};
```
