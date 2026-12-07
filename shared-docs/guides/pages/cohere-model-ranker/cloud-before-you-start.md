## Before you start

Before using the Cohere Ranker, make sure the following prerequisites are met.

- **Choose a rerank model**

    Decide which Cohere rerank model to use, such as `rerank-english-v3.0`. Your choice determines how semantic relevance is evaluated during reranking. For details, see [Cohere official documentation](https://docs.cohere.com/docs/models#rerank).

- **Integrate with Cohere and get your integration ID**

    To use Cohere Ranker, you must first integrate Cohere as a model provider in the [Zilliz Cloud console](https://cloud.zilliz.com/login). For detailed steps, see [Integrate with Model Providers](integrate-with-model-providers.md).

- **Plan a collection schema with a rerankable text field**

    Ensure that your collection includes one `VARCHAR` field containing the text to be reranked.
