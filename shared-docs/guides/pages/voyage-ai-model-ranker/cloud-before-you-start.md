## Before you start

Before using the Voyage AI Ranker, make sure the following prerequisites are met.

- **Choose a rerank model**

    Decide which Cohere rerank model to use, such as `rerank-2.5`. Your choice determines how semantic relevance is evaluated during reranking. For details, see [Voyage AI official documentation](https://docs.voyageai.com/docs/reranker).

- **Integrate with Voyage AI and get your integration ID**

    To use Voyage AI Ranker, you must first integrate Voyage AI as a model provider in the [Zilliz Cloud console](https://cloud.zilliz.com/login).

    After integration, Zilliz Cloud generates an **integration ID**, which you will reference when defining the rerank function. For detailed steps, see [Integrate with Model Providers](integrate-with-model-providers.md).

- **Plan a collection schema with a rerankable text field**

    Ensure that your collection includes one `VARCHAR` field containing the text to be reranked.
