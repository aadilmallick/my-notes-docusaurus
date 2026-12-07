## neural network intuition

### Why neural networks

Neural networks were modeled off biological brains, after seeing how small brains like bee brains had only 950,000 neurons and still did so much. However, results were not as expected.

- Bees have 950,000 neurons
- Flies have 100,000 neurons
- Nematodes have 302 neurons
- Humans have 100,000,000 neurons

Neural networks are great because they do the feature engineering for us. They use backpropagation to learn the features that contribute the most to the data and form a strong hypothesis without us having to do feature engineering or think of how the data is modeled beforehand.

Deep hidden layers implicitly learn features that humans would take forever to figure out.

![](https://i.imgur.com/rSYGsQb.jpeg)

#### Modeling neurons

Observations suggest that neurons don’t react readily, but instead suppress the input until it has grown so large that it triggers an output. You can think of this as a threshold that must be reached before any output is produced. 

>It’s like water in a cup: the water doesn’t spill over until it has first filled the cup. 


> [!NOTE]
Intuitively this makes sense: the neurons don’t want to be passing on tiny noise signals, only emphatically strong intentional signals.

A function that takes the input signal and generates an output signal, but takes into account some kind of threshold is called an **activation function**. 


![](https://i.imgur.com/M4EjqK0.jpeg)

To correctly model neurons, here are some principles we must represent mathematically in any neural network model:

- **nonlinear activation functions**: we must use nonlinear activation functions which have some threshold between "on" and "off"
- **take in inputs from various other neurons**: neurons take in inputs from multiple other neurons.
- **neurons are connected in layers**: neurons feed to other neurons in deeper layers.


Real neurons would be best modeled through step functions, but for easier computation of the gradient and to avoid the indifferentiability of step functions at the threshold point, we instead use the **sigmoid function**.


![](https://i.imgur.com/macaKR6.jpeg)



![](https://i.imgur.com/NnaK2Qd.jpeg)

#### Fully connected neural networks intuition

The most important thing about neurons is that they take input in from various neurons and then fire output as feeding input to various other neurons.

To model this, we create layers of neurons/nodes, where a layer takes in input from a previous layer and then feeds output to a subsequent layer.

**notation**

$w_{i,j}$ is used to refer to a single weight, where the first number is the node number the weight is coming from and the second number is the node number the weight is going to.

- For example, $w_{2,3}$ refers to a weight going from node 2 in the previous layer to node 3 in the next layer.


![](https://i.imgur.com/ZAhqVac.jpeg)

A feed forward process through the network looks like so:



![](https://i.imgur.com/KUvpUC7.jpeg)




**why fully connected layers?**

in real life, your brain is not modeled like a fully connected, sequential layer neural network. But the advantage of a fully connected ANN is that the unimportant weights can be tweaked to become 0, effectively turning off that neuron and creating a redundant, sparse representation of the true neural network.

>You might reasonably challenge this design and ask yourself why each node should connect to every other node in the previous and next layer. They don’t have to and you could connect them in all sorts of creative ways. We don’t because the uniformity of this full connectivity is actually easier to encode as computer instructions, and because there shouldn’t be any big harm in having a few more connections than the absolute minimum that might be needed for solving a specific task. The learning process will de­emphasise those few extra connections if they aren’t actually needed.

So at worst, the ANN is just redundant and wasting memory on unimportant weights and neurons that eventually get turned off to 0, but at least it can learn the patterns correctly.
### Learning rates

When updating weights, we need a learning rate as to not overshoot and be biased by the singular training sample we train on at a time. 

Think of a learning rate like memory. The smaller the learning rate, the more each training sample's influence is dampened and you get an average of all influences from all the training data.

>Easy! And this is an important idea in machine learning.We moderate the updates. That is,  
we calm them down a bit. Instead of jumping enthusiastically to each new A, we take a fraction  
of the change ΔA, not all of it. This way we move in the direction that the training example  
suggests, but do so slightly cautiously, keeping some of the previous value which was arrived at through potentially many previous training iterations. We saw this idea of moderating our  
refinements before ­ with the simpler miles to kilometres predictor, where we nudged the  
parameter cas a fraction of the actual error.

>This moderation, has another very powerful and useful side effect. When the training data itself  can’t be trusted to be perfectly true, and contains errors or noise, both of which are normal in  real world measurements, the moderation can dampen the impact of those errors or noise. It   smooths them out


Therefore having a fractional learning rate for weight updates is beneficial for these reasons:

- **moderates the updates and averages influence across training samples**: maintains memory and updates from previous training samples instead of being biased towards one training sample at a time.
- **mitigates against noise**: training samples may be noisy, thus a fractional learning rate only takes on a fraction of that noise instead of updating to all of it.

### Neural network approximation theory

We use neural networks because of how their nonlinear activation functions in each layer allow us to approximate any function possible, not just linear functions. 

> [!NOTE]
> A non-linear activation function is essential for a neural network to work. Otherwise, neural networks can only learn linear patterns.

A linear function can only perform regression well on data that follows a linear relationship, and can only run binary classification tasks where the decision boundary can neatly separate the two classes with a single line.

### Gradient descent

#### vanishing gradient problem

The **vanishing gradient problem** occurs in a neural network when the gradient is small, which causes the updates to also be small, which leads to training taking a longer time or even infinitely long because no updates are taking place.

This problem occurs when the gradient of cost with respect to a layer of nodes is small on average, which causes the previous layer to have an even smaller gradient, and so on.

This causes gradients to exponentially shrink as the network backpropagates, so the last layer gets sizeable updates while the first layer gets negligible tweaks or doesn't even update at all because its gradient is so small.

