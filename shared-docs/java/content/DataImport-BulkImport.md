# BulkImportUtils

Use the static methods of `io.milvus.bulkwriter.restful.BulkImportUtils` to manage bulk import jobs.

Add the `milvus-sdk-java-bulkwriter` dependency to your project. Each method takes a URL and a request object.

## Methods

- [bulkImport()](BulkImport/bulkImport.md) starts an import job.
- [getImportProgress()](BulkImport/getImportProgress.md) checks the status of a job.
- [listImportJobs()](BulkImport/listImportJobs.md) lists import jobs.
- [commitImport()](BulkImport/commitImport.md) commits a staged import.
- [abortImport()](BulkImport/abortImport.md) cancels an import.
