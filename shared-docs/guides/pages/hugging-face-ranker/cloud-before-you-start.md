## Before you start

Before using Hugging Face Ranker:

<div class="alert note">

Zilliz Cloud connects to Hugging Face through [`hf-inference`](https://huggingface.co/docs/inference-providers/providers/hf-inference) and uses the [`sentence-similarity`](https://huggingface.co/tasks/sentence-similarity) task for Hugging Face Ranker. Zilliz Cloud does not control whether a specific model is currently served by `hf-inference`, remains available, or meets your stability, latency, and output-quality requirements. Verify the selected model on Hugging Face and evaluate it for your workload before using it in production.

</div>

- Create a Hugging Face model provider integration and copy its integration ID. For instructions, see [Integrate with Model Providers](integrate-with-model-providers.md).

- Open the model's Hugging Face page and check the **Inference Providers** section. Verify that `hf-inference` currently serves the model for the `sentence-similarity` task.

- Ensure that the collection stores the candidate text in a non-nullable `VARCHAR` field. The rerank function must reference exactly one such field in `input_field_names`. The collection can contain other text fields.
