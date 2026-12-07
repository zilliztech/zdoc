## Example use on the Zilliz Cloud console

You can also use the Zilliz Cloud console to perform the above operations. For details, play the demo below.

<Supademo id="cmfxfue5c41ld10k86la66x1v" title=""  />

<Procedures>

1. Navigate to the **Overview** page of your target cluster.

1. Click on **Create Collection**.

1. Set the collection name, vector field, and varchar field.

1. Click on the **Settings** button next to your varchar field.

1. Switch on **Analyzer**.

1. Configure the analyzer.

1. Click on **Test** to see the results of applying the analyzer.

1. Click on **Save**.

</Procedures>

<div class="alert note">

Analyzer configurations are immutable after collection creation. To change the analyzer configuration, create a new collection with the desired settings and [migrate](migrate-between-clusters.md) your data.

</div>
