
## Intro NLP
### History of embeddings and NLP

![](https://i.imgur.com/MybeF6Z.jpeg)



1. **Bag of words**: frequency based word prediction and one-hot encoding for unique representation of words.
2. **Word2vec**: start of semantic embedding representations of words
3. **encoder only transformers**: use attention mechanism and transformer encoder architecture to grasp semantic meaning and context of numerous tokens at a single time.
4. **decoder only transformers**: only generative in nature, spit out text rather than encoding semantic meaning
5. **encoder-decoder models**: output text and also encode semantic info for better text output

### Tokenization and bag of words

We split up a corpus of text into tokens via a process called **tokenization**, and then count the unique tokens to make up the **vocabulary**.


![](https://i.imgur.com/1BcmClj.jpeg)



#### Bag of words representation

We want to numerically represent words and sentences somehow so we can train a system on textual info. Here are two existing techniques that are inferior to word embeddings:

- **bag of words:** Simply encoding frequency of words within a sentence. This does not encode grammar correctly, making it useless for slightly complex sentences.
- **one hot encoding:** Doesn’t take into account similarity between words.

You can one-hot encode all the tokens in a sentence, and then add them together to get a vector representation of a specific sentence, called a **bag of words** representation.

> [!NOTE]
> It's basically just dummy frequency counting, but we can see at the earliest stages how combining individual tokens together is essential to understand the full context of a sentence.


![](https://i.imgur.com/AKfugrg.jpeg)

> [!NOTE]
> **Key insight**: Bag of words only considers frequency, not the semantic nature of text. That's why we need word embeddings.

#### Cons of one-hot encoding

Similar vectors would be words that mean similar things - that's the essence of what makes for a good word embedding.

However, each one-hot encoded vocab embedding is orthogonal to each other (have a dot product of 0 thus similarity of 0), meaning they all have the exact same similarity.


![](https://i.imgur.com/oBz8jBw.jpeg)

#### Special tokens

Tokenizers often have special tokens:

- `<EOS>` : end of sentence token, used to mark the end of a sentence.
- `<UNK>` : used to denote an unknown word not in the vocabulary.
## Language models intro

A [**language model**](https://developers.google.com/machine-learning/glossary#language-model) estimates the probability of a [**token**](https://developers.google.com/machine-learning/glossary#token) or sequence of tokens occurring within a longer sequence of tokens. A token could be a word, a subword (a subset of a word), or even a single character.

In language models, **context** is helpful information before or after the target token. Context can help a language model determine whether "orange" refers to a citrus fruit or a color.

The evolution of language models is like so, where each one progressively uses context better and better:

1. **N-gram**: frequency-based prediction of the next word given an $n-1$ length sequence of words as input.
2. **Naive Bayes**: probabilistic-based and frequency prediction based on bayesian theory to predict the next word
3. **neural language models**: a fully-connected ANN that one-hot encodes n-grams, Concatenates them together and then feeds them in as input and then outputs softmax probability layer to find the next most likely word. 
	- This is also used to train embeddings via treating the first hidden layer as the embedding matrix.
4. **recurrent neural network**: learns weights to create a "hidden state" of a sentence with each input feed forward, so it learns semantic context token by token
5. **transformers**: via multi-head attention, parallelizes semantic encoding of each token from its surrounding context.

Basically, any language model's task is given an input word or words, to predict the next word:

![](https://jalammar.github.io/images/word2vec/language_model_blackbox_output_vector.png)

### Mathematical formalism

Language models take in a sentence and calculate the probability of that sentence occurring in the real word out of all possible sentences, like $P(sentence)$.

> [!NOTE]
> The mathematical way to look at a language model is that it models the probability of observing a particular sequence of words, and it always chooses the next word with the highest probability of occurring given a previous sequence of words.

The basic model of a language model is just conditional probability: the probability of three words occurring in a sequence is as follows:

$$  
P(y^{<1>}, y^{<2>}, y^{<3>} ) = P(y^{<1>})P(y^{<2>}|y^{<1>})P(y^{<3>}|y^{<2>},y^{<1>})  
$$

![](https://i.imgur.com/vlHP8ZJ.jpeg)


### Character vs word models

Character LMs basically split up each word into individual characters and instead model the probability of a sequence of characters instead of a sequence of words.

- **pro - not limited by vocabulary:** Since you are predicting characters instead of words, your vocabulary is small and there are no unknown words, and you can generate any type of token sequence even if it's not in your vocabulary
- **cons - computationally expensive, does not encode context well:** More computationally expensive to train and does not capture long-range dependencies like grammar in a sentence. Also ends up in longer sequences, since there is no `<EOS>` token.

> [!NOTE]
> Most people use word-type language models instead of character-level models, but in some use cases, character-level type models are far better.

### N-gram

#### Problem statement

We want to design a autocorrect functionality, which requires knowing the probabilities of certain combinations of words.

Consider these phrases: “Table Mountain is beautiful,” “Table Mountain is huge.” They are familiar and make sense, but “Table Mountain is pangolin” and “Table Mountain is midnight” seem completely wrong. You may have heard the first phrases but never the others. 

This suggests that there is a natural way to determine these probabilities: analyze collections of text and observe how words are actually used. The foundational principle for this approach was articulated decades ago by the British linguist John Rupert Firth, who famously stated, "you shall know a word by the company it keeps"


#### Intro

An n-gram is a sequence of **_n_ words** that appear together in text. By counting how often different n-grams occur in large amounts of text, you can build a simple yet effective way to capture patterns of language.

N-grams works by statistically analyzing the co-occurence of words. 

For example, if a model sees "jollof rice" hundreds of time in a dataset, then $P(rice | jollof)$, which is the probability of the word "rice" immediately following given "jollof" is present, will be very high.

If you want the probability of word B following context A, you just count how often you see A and B together, and divide that by how often you see context A all by itself, which is the formula for conditional probability:

$$P(B | A) = \frac{P(A \cap B)}{P(A)}$$

When it comes to n-grams, the probability of a word is just the number of times it appears in the dataset divided by the number of words in the dataset. Here's an example:

$$P(\text{rice} \mid \text{jollof}) = \frac{\text{Count}(\text{jollof rice})}{\text{Count}(\text{jollof})}
$$


> [!NOTE]
> **Some intuition**
> ***
>  So if you're trying to predict what comes after New York, and your data shows New York City appears 300 times, but New York appears once, then the model will predict city with extremely high confidence.



![](https://i.imgur.com/lOUfPgr.jpeg)


- **unigrams**: When n=1.
- **bigrams**: When n=2
- **trigrams**: When n=3.
- **context window**: The $n-1$ words that serve as preceding context in an n-gram model.

![](https://i.imgur.com/EXAzKYO.jpeg)

![](https://storage.googleapis.com/cloud-training/cls-html5-courses/GDM/BuildYourOwnSmallLanguageModel/course/en/assets/680caf78f936a2caa531d6f3/original.svg)

#### Limitations and the context problem

Here are the two main problems.

- **small context window**: a small context window and repetitive nature makes it a fundamental weakness for NLP
- **data sparsity**: as $n$ increases, the possible combinations of n-grams increases and the probability of a certain 4 or 5-word combination appearing will be near zero for almost all combinations, leading to the model being useless.
	- Even for $n=2$, about 99.95% of bigrams have a probability of 0, meaning they don't appear even once even in a dataset of 26,000,000 bigram possibilities.
	- For any context A, the probability $𝑃(B∣A)$ will be 0 for most tokens B.

> [!NOTE]
> Because of these limitations, transformers are much better for predicting the next word, since a transformer trains enough to understand grammar rules and context.


> [!IMPORTANT]
> **But why not just increase the window size and make $n$ large?**
> ***
> Longer N-grams would certainly provide more context than shorter N-grams. However, as N grows, the relative occurrence of each instance decreases. When N becomes very large, the language model typically has only a single instance of each occurrence of N tokens, which isn't very helpful in predicting the target token.

Here are some other limitations:

1. **Small corpus size:** The Africa Galore dataset is small, which limits the model's ability to extract meaningful patterns about language.  
2. **Inability to handle words that do not appear in the dataset:** If an n-gram model encounters a context sequence (n-gram) that is not found in the dataset, it is unable to estimate the probability of the next word and stops generating text.  
3. **Predictability and repetitiveness:** The model relies on frequency counts to generate words, making outputs repetitive. Since the dataset is small, it will likely generate the same text structure every time.  
4. **Lack of contextual awareness**: Since n-grams only consider the last $n-1$ words, they ignore long-range dependencies. For instance, for the prompt “Jide was hungry, so she went looking for”, a trigram model will predict the next word based on “looking for” but will not retain the more important broader context of Jide being hungry. Moreover, the model sometimes misgenders Jide and uses "he" to refer to her.

#### Building an N-gram model

To build an n-gram language model, you need to determine the counts of all n-grams and (n-1)-grams so you can find all the conditional probabilities.

1. Determine value of $n$.
2. Tokenize text into n-grams
3. Create a dictionary where the keys are the context, which have a length of $n-1$ tokens, and the values are a frequency dictionary of the next token.
4. Loop through the dictionary, and for each context key, calculate the probability of the n-gram for a certain next token by dividing the count of the next token over the total of the frequency dictionary. Repeat for all possible next tokens based on the context (frequency of next token is greater than 0).

>For example, if the dataset consists of the two sentences "Table Mountain is tall." and "Table Mountain is beautiful." then the function called with `n = 3` should return:
>
>```
>{
>   "Table Mountain": Counter({"is": 2}),
>   "Mountain is": Counter({"tall": 1, "beautiful": 1})   
>}
>```


```python
# space tokenizer
def space_tokenize(text: str) -> list[str]:
    """
    space tokenizer, splits text on a space
    """
    tokens = text.split(" ")
    return tokens

# generate n grams
def generate_ngrams(text: str, n: int) -> list[tuple[str]]:
    """Generates n-grams from a given text.

    Args:
        text: The input text string.
        n: The size of the n-grams (e.g., 2 for bigrams, 3 for trigrams).

    Returns:
        A list of n-grams, each represented as a list of tokens.
    """

    # Tokenize text.
    tokens = space_tokenize(text)

    # Construct the list of n-grams.
    ngrams = []

    # Add your code here.
    for i in range(len(tokens) - n + 1):
      ngrams.append(tuple(tokens[i:i+n]))

    return ngrams

# generates dictionary of context -> next token
def get_ngram_counts(dataset: list[str], n: int) -> dict[str, Counter]:
    """Computes the n-gram counts from a dataset.

    This function takes a list of text strings (paragraphs or sentences) as
    input, constructs n-grams from each text, and creates a dictionary where:

    * Keys represent n-1 token long contexts `context`.
    * Values are a Counter object `counts` such that `counts[next_token]` is the
      count of `next_token` following `context`.

    Args:
        dataset: The list of text strings in the dataset.
        n: The size of the n-grams to generate (e.g., 2 for bigrams, 3 for
            trigrams).

    Returns:
        A dictionary where keys are (n-1)-token contexts and values are Counter
        objects storing the counts of each next token for that context.

    """

    # Define the dictionary as a defaultdict that is automatically initialized
    # with an empty Counter object. This allows you to access and set the value
    # of ngram_counts[context][next_token] without initializing
    # ngram_counts[context] or ngram_counts[context][next_token] first.
    # Reference
    # https://docs.python.org/3/library/collections.html#collections.Counter and
    # https://docs.python.org/3/library/collections.html#collections.defaultdict
    # for more information on how to use defaultdict and Counter types.
    ngram_counts = defaultdict(Counter)

    for paragraph in dataset:
        # Add your code here.
        n_grams = generate_ngrams(paragraph, n)
        for ngram in n_grams:
          context = " ".join(ngram[:-1])
          next_token = ngram[-1]
          ngram_counts[context][next_token] += 1

    return dict(ngram_counts)

def build_ngram_model(
    dataset: list[str],
    n: int
) -> dict[str, dict[str, float]]:
    """Builds an n-gram language model.

    This function takes a list of text strings (paragraphs or sentences) as
    input, generates n-grams from each text using the function get_ngram_counts
    and converts them into probabilities.  The resulting model is a dictionary,
    where keys are (n-1)-token contexts and values are dictionaries mapping
    possible next tokens to their conditional probabilities given the context.

    Args:
        dataset: A list of text strings representing the dataset.
        n: The size of the n-grams (e.g., 2 for a bigram model).

    Returns:
        A dictionary representing the n-gram language model, where keys are
        (n-1)-tokens contexts and values are dictionaries mapping possible next
        tokens to their conditional probabilities.
    """

    # A dictionary to store P(B | A).
    # ngram_model[context][token] should store P(token | context).
    ngram_model = {}

    # Use the ngram_counts as computed by the get_ngram_counts function.
    ngram_counts = get_ngram_counts(dataset, n)

    # Loop through the possible contexts. `context` is a string
    # and `next_tokens` is a dictionary mapping possible next tokens to their
    # counts of following `context`.
    for context, next_tokens in ngram_counts.items():

        # Compute Count(A) and P(B | A) here.
        # Add your code here.
        ngram_model[context] = {}
        for token, count in next_tokens.items():
          ngram_model[context][token] = count / next_tokens.total()

    return ngram_model
```

##### Next-word prediction

1. Create the dictionary mapping the $n-1$ token context to its conditional distribution given the context.
2. Given a random combination of $n - 1$ tokens, generate words by sampling from the conditional distribution, given that combination of $n-1$ tokens actually exists in our dictionary. You should notice that next tokens with the highest probability will be chosen more often.
3. Once a token is chosen/generated, slide the window to leave out the first token and only include the last $n - 1$ tokens as context for the next generation. Repeat this step until you generate as many words as you want.


> [!WARNING] 
> While it intuitively seems that a larger context (greater 𝑛) would lead to better quality output by capturing more long-range dependencies in language, it quickly runs into the problem of data sparsity since most n-grams will never be observed in the dataset.

```python
def generate_next_n_tokens(
    n: int,
    ngram_model: dict[str, dict[str, float]],
    prompt: str,
    num_tokens_to_generate: int,
) -> str:
    """Generates `num_tokens_to_generate` tokens following a given prompt using
    an n-gram language model.

    This function takes an n-gram model and uses it to predict the most
    likely next token for the given prompt. The generation process
    continues iteratively, appending predicted tokens to the prompt until the
    desired number of tokens is generated or a context is
    encountered for which the model has no predictions.

    Args:
        n: The size of the n-grams to use (e.g., 2 for a bigram model).
        ngram_model: A dictionary representing the n-gram language model.
        prompt: The starting text prompt for generating the next tokens.
        num_tokens_to_generate: The number of words to generate following
            the prompt.

    Returns:
        A string containing the original prompt followed by the generated
        tokens. If no valid continuation is found for a given context, the
        function will return the text generated up to that point and print a
        message indicating that no continuation could be found.
    """

    # Split prompt into individual tokens.
    generated_words = space_tokenize(prompt)

    for _ in range(num_tokens_to_generate):
        # Get last (n-1) tokens as context.
        context = generated_words[-(n - 1):]
        context = " ".join(context)
        if context in ngram_model:
            # Sample next word based on probabilities.
            next_word = random.choices(
                list(ngram_model[context].keys()),
                weights=ngram_model[context].values()
            )[0]

            generated_words.append(next_word)
        else:
            print(
                "⚠️ No valid continuation found. Change the prompt or"
                " try sampling another continuation.\n"
            )
            break

    return " ".join(generated_words)
```

##### Custom class

```python
class NLP_utils():

  @staticmethod
  def space_tokenize(text: str) -> list[str]:
    tokens = text.split(" ")
    return tokens

class N_grams():
  ngram_model: dict[str, dict[str, float]]

  def __init__(self, n : int, dataset: list[str]) -> None:
      self.n = n
      self.dataset = dataset
      self.build_ngram_model()
  
  def generate_ngrams(self, text: str) -> list[tuple[str]]:
    """Generates n-grams from a given text.

    Args:
        text: The input text string.
        n: The size of the n-grams (e.g., 2 for bigrams, 3 for trigrams).

    Returns:
        A list of n-grams, each represented as a list of tokens.
    """

    # Tokenize text.
    tokens = NLP_utils.space_tokenize(text)

    # Construct the list of n-grams.
    ngrams = []

    # Add your code here.
    n = self.n
    for i in range(len(tokens) - n + 1):
      ngrams.append(tuple(tokens[i:i+n]))

    return ngrams
  
  def get_ngram_counts(self) -> dict[str, Counter]:
    """Computes the n-gram counts from a dataset.

    This function takes a list of text strings (paragraphs or sentences) as
    input, constructs n-grams from each text, and creates a dictionary where:

    * Keys represent n-1 token long contexts `context`.
    * Values are a Counter object `counts` such that `counts[next_token]` is the
      count of `next_token` following `context`.

    Args:
        dataset: The list of text strings in the dataset.
        n: The size of the n-grams to generate (e.g., 2 for bigrams, 3 for
            trigrams).

    Returns:
        A dictionary where keys are (n-1)-token contexts and values are Counter
        objects storing the counts of each next token for that context.

    """
    ngram_counts = defaultdict(Counter)
    n = self.n

    for paragraph in self.dataset:
        # Add your code here.
        n_grams = self.generate_ngrams(paragraph, n)
        for ngram in n_grams:
          context = " ".join(ngram[:-1])
          next_token = ngram[-1]
          ngram_counts[context][next_token] += 1

    return dict(ngram_counts)
    
  def generate_next_n_tokens_greedy_sampling(
    self,
    prompt: str,
    num_tokens_to_generate: int,
) -> str:
    """Generates `num_tokens_to_generate` tokens following a given prompt using
    an n-gram language model.

    This function takes an n-gram model and uses it to predict the most
    likely next token for the given prompt. The generation process
    continues iteratively, appending predicted tokens to the prompt until the
    desired number of tokens is generated or a context is
    encountered for which the model has no predictions.

    Args:
        n: The size of the n-grams to use (e.g., 2 for a bigram model).
        ngram_model: A dictionary representing the n-gram language model.
        prompt: The starting text prompt for generating the next tokens.
        num_tokens_to_generate: The number of words to generate following
            the prompt.

    Returns:
        A string containing the original prompt followed by the generated
        tokens. If no valid continuation is found for a given context, the
        function will return the text generated up to that point and print a
        message indicating that no continuation could be found.
    """

    # Split prompt into individual tokens.
    generated_words = NLP_utils.space_tokenize(prompt)
    n = self.n

    for _ in range(num_tokens_to_generate):
        # Get last (n-1) tokens as context.
        context = generated_words[-(n - 1):]
        context = " ".join(context)
        if context in self.ngram_model:
            # Choose next word via MAP estimate (highest probability)
            next_word_index = list(self.ngram_model[context].values()).index(max(self.ngram_model[context].values()))
            next_word = list(self.ngram_model[context].keys())[next_word_index]
            generated_words.append(next_word)
        else:
            print(
                "⚠️ No valid continuation found. Change the prompt or"
                " try sampling another continuation.\n"
            )
            break

    return " ".join(generated_words)
  
  def build_ngram_model(
    self,
) -> dict[str, dict[str, float]]:
    """Builds an n-gram language model.

    This function takes a list of text strings (paragraphs or sentences) as
    input, generates n-grams from each text using the function get_ngram_counts
    and converts them into probabilities.  The resulting model is a dictionary,
    where keys are (n-1)-token contexts and values are dictionaries mapping
    possible next tokens to their conditional probabilities given the context.

    Args:
        dataset: A list of text strings representing the dataset.
        n: The size of the n-grams (e.g., 2 for a bigram model).

    Returns:
        A dictionary representing the n-gram language model, where keys are
        (n-1)-tokens contexts and values are dictionaries mapping possible next
        tokens to their conditional probabilities.
    """

    # A dictionary to store P(B | A).
    # ngram_model[context][token] should store P(token | context).
    ngram_model = {}
    n = self.n

    # Use the ngram_counts as computed by the get_ngram_counts function.
    ngram_counts = get_ngram_counts(self.dataset, n)

    # Loop through the possible contexts. `context` is a string
    # and `next_tokens` is a dictionary mapping possible next tokens to their
    # counts of following `context`.
    for context, next_tokens in ngram_counts.items():

        # Compute Count(A) and P(B | A) here.
        # Add your code here.
        ngram_model[context] = {}
        for token, count in next_tokens.items():
          ngram_model[context][token] = count / next_tokens.total()

    self.ngram_model = ngram_model

  def generate_next_n_tokens(
    self,
    prompt: str,
    num_tokens_to_generate: int,
) -> str:
    """Generates `num_tokens_to_generate` tokens following a given prompt using
    an n-gram language model.

    This function takes an n-gram model and uses it to predict the most
    likely next token for the given prompt. The generation process
    continues iteratively, appending predicted tokens to the prompt until the
    desired number of tokens is generated or a context is
    encountered for which the model has no predictions.

    Args:
        n: The size of the n-grams to use (e.g., 2 for a bigram model).
        ngram_model: A dictionary representing the n-gram language model.
        prompt: The starting text prompt for generating the next tokens.
        num_tokens_to_generate: The number of words to generate following
            the prompt.

    Returns:
        A string containing the original prompt followed by the generated
        tokens. If no valid continuation is found for a given context, the
        function will return the text generated up to that point and print a
        message indicating that no continuation could be found.
    """

    # Split prompt into individual tokens.
    generated_words = NLP_utils.space_tokenize(prompt)
    n = self.n

    for _ in range(num_tokens_to_generate):
        # Get last (n-1) tokens as context.
        context = generated_words[-(n - 1):]
        context = " ".join(context)
        if context in self.ngram_model:
            # Sample next word based on probabilities.
            next_word = random.choices(
                list(self.ngram_model[context].keys()),
                weights=self.ngram_model[context].values()
            )[0]

            generated_words.append(next_word)
        else:
            print(
                "⚠️ No valid continuation found. Change the prompt or"
                " try sampling another continuation.\n"
            )
            break

    return " ".join(generated_words)
```


### Naive-bayes

The **Naive Bayes classifier** is a probabilistic machine learning algorithm frequently used for classification tasks, most notably for **spam filters**.

At its heart, the algorithm calculates the probability that a piece of data belongs to a specific class based on its features, which follows **Baye's rule**.

![](https://i.imgur.com/1DZ8JBN.jpeg)

 Using the example of a **spam filter**, if you want to determine if an email is "Spam" or "Not Spam," the classifier looks at the words contained in that email. It calculates the likelihood of those specific words appearing in a "Spam" email versus a "Not Spam" email.


![](https://i.imgur.com/9WhG8KK.jpeg)

> [!NOTE]
> This algorithm is considered **naive** because it makes the assumption via conditional probability that all words/events are *independent* to each other, which is a very false assumption when it comes to language.


- **con - naive**: It is called "Naive" because it makes a simplifying assumption: it treats the occurrence of each word in the email as **independent** of all other words. 
- **pro - computationally efficient**: While in reality, word order and context matter, this assumption makes the algorithm **computationally efficient** and surprisingly effective for text classification
- **pro - becomes more accurate with more predictors**: as more independent predictors are added, the accuracy of this algorithm goes up.


### NNLM

A neural network language model is a simple neural network model that takes in the one-hot encoded version of an n-gram and feed forwards it through at least hidden layer and then to a final softmax output layer to create a probability distribution for predicting the next most likely token.

1. Given an n-gram, one-hot encode them and concatenate them, and then feed-forward it through the NNLM to get the softmax output.

![](https://jalammar.github.io/images/word2vec/skipgram-language-model-training-2.png)

2. Via supervised learning, calculate the error as the true one-hot encoded word minus the softmax prediction vector, then backpropagate.

![](https://jalammar.github.io/images/word2vec/skipgram-language-model-training-5.png)

## Word Embeddings

### Why word embeddings


**motivation**
***


We need a way to semantically represent words in a language so that a computer can "understand" a language mathematically. 

This means we have to convert words into numbers, which is something a computer can understand. We call these word to number conversions as **embeddings**, and they must have these properties in order to be useful.

Finding a word embedding is the idea of somehow representing the meaning of word with a vector of numbers. 

Each word embedding will be highly dimensional, where each additional dimension acts like a different axis of meaning. For example:

- The word **cats** has a large positive magnitude on the "animal" axis and "plural" axis, but a large negative magnitude on the "fruit" axis


![](https://i.imgur.com/GZHSDEL.jpeg)


**the limitations of one-hot encodings**

Reviewing these one-hot encodings, you notice several problems with this representation of the data.

- **Number of weights.** Large input vectors mean a huge number of [**weights**](https://developers.google.com/machine-learning/glossary#weight) for a [**neural network**](https://developers.google.com/machine-learning/glossary#neural-network). With M entries in your one-hot encoding, and N nodes in the first layer of the network after the input, the model has to train MxN weights for that layer.
- **Number of datapoints.** The more weights in your model, the more data you need to train effectively.
- **Amount of computation.** The more weights, the more computation required to train and use the model. It's easy to exceed the capabilities of your hardware.
- **Amount of memory.** The more weights in your model, the more memory that is needed on the accelerators that train and serve it. Scaling this up efficiently is very difficult.
- **Difficulty of supporting on-device machine learning (ODML).** If you're hoping to run your ML model on local devices (as opposed to serving them), you'll need to be focused on making your model smaller, and will want to decrease the number of weights.
- **same distance**: all one-hot encoded vectors are orthogonal to all other one-hot encoded vectors, making the distance between them all the same, thus making semantic meaning impossible to encode.

Embeddings are lower-dimensional representations of sparse data, encoding all the info from a one-hot encoded vector into a compact representation. 

> [!NOTE]
> Embeddings work better than one-hot encodings because they are basically lossless compression for one-hot encoded vectors - they represent the same data, just compacted to reduce the dimensionality of the ML model that uses embeddings.

**benefits of embeddings**

- **compact, less computationally expensive representation**: Word embeddings are more compact and less computationally expensive than one-hot encoded vector representations because word embeddings have a fixed dimensionality that doesn't change with dictionary size. 
	- And they are not sparse vectors, which allows them to compact and encode much more information.
- **encodes semantic meaning**: because embeddings can be learned to have different distances from each other, that those distances in a hyperdimensional plane can encode for semantic meaning between different words as opposed to one-hot vectors which are all orthogonal to each other and thus have the same distance.
### Embedding similarity
***

In an embedding, the distance between any two items can be calculated mathematically, and can be interpreted as a measure of relative similarity between those two items.

Word embedding similarity is embodied by subtracting vectors. Here is an example:

$$ e_{man} - e_{woman} \approx e_{king} - e_{queen} $$

A neural network that learns word embeddings would encode difference between words as a direction, like how the difference between a man and woman is the same difference as the difference between a king and queen, which is gender.

Therefore you could encode the word “queen” like so via analogy reasoning:

$$ e_{queen} = e_{king} - (e_{man} - e_{woman}) $$

Another cool effect is that this works the exact same as analogies: *“man:woman as king:queen”.*

![](https://jalammar.github.io/images/word2vec/king-analogy-viz.png)

Therefore there are two desirable properties of good word embeddings:

- Words representing similar concepts will be closer together in the vector space.
- Words representing different concepts will be farther away and have a lower similarity score.



![](https://i.imgur.com/RnA7jp9.jpeg)




#### **cosine similarity**
***

Cosine similarity uses the property of the dot product to measure how close two vectors are together in space.

$$ sim(u, v) = \cos \theta = \frac{u \cdot v}{\| u \| \| v \|} $$

> [!NOTE]
> We use cosine similarity to measure how similar two word embeddings are because that metric works the same no matter the dimensionality.

This lets us find words via analogy-reasoning tasks, where we try to maximize the similarity between one word and then distance differential of another analogy:


![](https://i.imgur.com/3nikNUu.jpeg)


### Different types of embeddings

After you train an embedding model to learn the semantic representations of words, then you can embed any token into an embedding.

Computers only understand tokens, not words, since words are ambiguous.

However, tokens are not ideal representations for the human language because you often have to split up words like "vocalization" into their semantic stems "vocal" + "ization" (if you didn't do this you would have a ginormous dictionary size), but you can then combine those token embeddings together through a specific **pooling method** (e.g. averaging the embeddings together) to achieve a semantic embedding representing the entire word.

> [!NOTE]
> A common misconception is that tokenizers split text by spaces. In reality, tokenizers break words into subword tokens so a fixed vocabulary can represent unfamiliar or complex words.

![](https://i.imgur.com/fqe02HA.jpeg)
We can do this for all types of sizes of text to achieve semantic representations for one or multiple tokens in a semantic language sense (words, sentences, paragraphs):

- **token embedding**: when an embedding model takes in a token as input and spits out an embedding.
- **Word embeddings:** Vectors that represent a whole word. When a word is split into multiple tokens, pooling those token vectors via some pooling method produces a single word embedding.
- **Sentence embeddings:** Vectors that summarize a full sentence using similar combination steps over its parts.
- **Document embeddings:** Vectors that represent longer texts, such as paragraphs or whole articles, in one fixed-size list of numbers.

Basically, to build up from token embeddings to word embeddings and beyond, you just pool the embeddings together.



![](https://i.imgur.com/gmYnheZ.jpeg)




#### Pooling methods

There are different ways to combine token embeddings to form a word embedding, which are called **pooling methods**:

- **average pooling**: a naive heuristic that simply averages token embeddings together to form word, sentence, and document embeddings.
	- **when it works well**: For short phrases or straightforward combinations where traits blend smoothly, an average acts like a center point between the parts. Early sentence encoders and bag-of-embeddings baselines used mean pooling for this reason.
	- **When averaging breaks down:** Word order and grammar disappear when you take a plain average. The words `dog bites man` and `man bites dog` have the exact same average vector even though their meanings flip completely.
- **attention pooling**: weighted average pooling for tokens based on their context weight to other tokens. This encodes semantic meaning much better than just naive average pooling.
	- The token's vector is updated using surrounding tokens in the sentence before you read off the word's vector.
	- For example, in _"river bank"_ vs. _"savings bank"_, surrounding words shift the token's vector in context rather than leaving it fixed like [Word2Vec](https://learn.deeplearning.ai/courses/how-transformer-llms-work/lesson/ch1aa/understanding-language-models%3A-\(word\)-embeddings).
- **Weighted averaging (TF-IDF or importance weights):** Multiply each subword token vector by a weight before averaging so rare or more informative pieces count more than generic suffixes.

> [!NOTE]
> Averaging token embeddings is a fast, simple baseline for combining pieces of text, not a mathematically proven law of language.
> 
> Whether that average captures the true meaning of `vocalization` depends heavily on the model, the words, and the task. Sometimes it works well as a rough summary, and sometimes it blurs or distorts the meaning.

#### Static vs Contextual embeddings

This leads us to the two different ways we can create and use embeddings:

- **static embeddings**: embeddings that are produced via an embeddings model, learned during training and then fixed in prod, where each token has a unique, fixed embedding representation.
- **contextual embeddings**: embeddings that dynamically change via attention and transformers, encoding different semantic meaning based on the surrounding context of the token.

One limitation of `word2vec` **static embedding** vectors is that words can mean different things in different contexts. "Yeah" means one thing on its own, but the opposite in the phrase "Yeah, right." "Post" can mean "mail," "to put in the mail," "earring backing," "marker at the end of a horse race," "postproduction," "pillar," "to put up a notice," "to station a guard or soldier," or "after," among other possibilities.

**Contextual embeddings** were developed to address this limitation. Contextual embeddings allow a word to be represented by multiple embeddings that incorporate information about the surrounding words as well as the word itself. _Orange_ would have a different embedding for every unique sentence containing the word in the dataset.

Here are some examples of embedding models that produce contextual embeddings:

- **ELMo**: Some methods for creating contextual embeddings, like [ELMo](https://wikipedia.org/wiki/ELMo), take the static embedding of an example, such as the `word2vec` vector for a word in a sentence, and transform it by a function that incorporates information about the words around it. This produces a contextual embedding.
- **BERT**: [BERT](https://developers.google.com/machine-learning/glossary#bert-bidirectional-encoder-representations-from-transformers) models mask part of the sequence that the model takes as input.
- **Transformers**: Transformer models use a [self-attention](https://developers.google.com/machine-learning/glossary#self-attention-also-called-self-attention-layer) layer to weight the relevance of the other words in a sequence to each individual word. 
	- They also add the relevant column from a **positional embedding matrix** (see [positional encoding](https://developers.google.com/machine-learning/glossary#positional-encoding)) to each previously learned token embedding, element by element, to produce the input embedding that is fed into the rest of the model for inference. 
	- This **input embedding**, unique to each distinct textual sequence, is a contextual embedding.

> [!NOTE]
> Another common misconception is that contextual embeddings replace token embeddings completely. In practice, models still start with token embeddings and use layers like [self-attention](https://learn.deeplearning.ai/courses/how-transformer-llms-work/lesson/bpx95/self-attention) to refine them based on surrounding tokens.




### Word embeddings in production
#### Visualizing word embeddings and dimensionality reduction

Good word embeddings will have similar words be closer together in the vector space and more different words farther apart. 

To verify this is the case however, we need some way of projecting a multi-dimensional word embedding into two dimensions so we plot them on a cartesian coordinate space. Hint - **dimensionality reduction**.

There are many mathematical techniques that capture the important structures of a high-dimensional space in a low-dimensional space. In theory, any of these techniques can be used to create an embedding for a machine learning system.

- **TSNE**: for visualization
- **PCA**: For example, [principal component analysis](https://wikipedia.org/wiki/Principal_component_analysis) (PCA) has been used to create word embeddings. Given a set of instances like [**bag of words**](https://developers.google.com/machine-learning/glossary#bag-of-words) vectors, PCA tries to find highly correlated dimensions that can be collapsed into a single dimension.


#### Token Semantics

We often remove stop words like “is”, “or”, “both” because they don’t have a lot of semantic meaning and are context-specific. There is no point creating embeddings for those.


#### Transfer learning

You usually find word embeddings by training on a large corpus of words (1 billion to 10 billion words), then you use that learned embedding matrix as word embeddings for a another task with a much smaller dataset (100K to 1 million tokens), which is **transfer learning**.


### Word embedding approaches overview

#### Training embeddings overview

Embeddings will usually be specific to the task, and differ from each other when the task differs. 

> [!NOTE]
> For example, the embeddings generated by a vegetarian versus non-vegetarian classification model will be different from the embeddings generated by a model that suggests dishes based on time of day or season. "Cereal" and "breakfast sausage" would probably be close together in the embedding space of a time-of-day model but far apart in the embedding space of a vegetarian versus non-vegetarian model, for example. 

While embeddings differ from task to task, one task has some general applicability: predicting the context of a word. Models trained to predict the context of a word assume that words appearing in similar contexts are semantically related. For example, training data that includes the sentences "They rode a burro down into the Grand Canyon" and "They rode a horse down into the canyon" suggests that "horse" appears in similar contexts to "burro." 

> [!NOTE]
> It turns out that embeddings based on semantic similarity work well for many general language tasks.

#### NNLM and embedding matrix

NNLMs are neural network language models, whose task is given an input one-hot encoded word(s), try to predict the next word.

The fun fact is we can actually learn an **embedding matrix** representation to find semantic embeddings for each of the one-hot encoded vectors we train on, just by virtue of training this language model approach.



![](https://i.imgur.com/EBNgOcc.jpeg)

Therefore the neural network architecture is as follows:

- **input layer:** A $d$ (embedding dimensionality) long one-hot vector encoding the “context” word for a unigram architecture, or $nd$ dimensional one-hot vector for an n-gram architecture where you concatenate $n$ one-hot encoded vectors together.
- **first layer (embedding layer):** A dense layer, which can either be larger than the input layer as to not lose information, or smaller to condense information.
- **output layer:** A softmax layer of $d$ elements built to predict the target word from the context, where if element indexed $i$ has the largest probability in the distribution, then $o_i$ is the output.

However, there are three main drawbacks to this approach:

1. **computationally expensive**: With a vocab size of just 10,000, even a single hidden layer could mean hundreds of millions of parameters.
2. **order is not encoded**: All one-hot encoded vectors are fed in at once to a dense layer, meaning order is not encoded at all.
3. **training time is slow**

**training approach**

The NNLM approach is to train on n-grams with a sliding window of size $n-1$, where each window contributes 1 training sample to train on:

![](https://jalammar.github.io/images/word2vec/lm-sliding-window-4.png)

**embedding matrix**

After training is over, the weights between the input layer and the embedding layer are called the **embedding matrix** because they will have learned how to encode the semantic meaning of individual words.

Multiplying a one-hot encoded word by its learned embedding matrix will output its unique **static embedding**.

We represent the matrix of word embeddings as a $d \times v$ matrix $E$, where $d$ is the dimensionality of the embedding and $v$ is the vocabulary length - as in all the words you’re trying to embed.

- $o_{i}$: denotes the one-hot encoded vector of the $i$th word in the vocab, with dimensions $(v, 1)$
- $e_{i}$: denotes the embedding of the $i$th word in the vocab with dimensions $(d, 1)$

The embedding matrix is useful because it lets us translate from one-hot encoded vectors to word embedding vectors via simple matrix multiplication of the one-hot vector by the embedding matrix:

$$e_i = E o_i$$


![](https://i.imgur.com/gOiKNvl.jpeg)


### Word2Vec

While it's an older example, and largely superseded by other models, the **word2vec** model created by google remains useful for illustration. 

`word2vec` trains on a corpus of documents to obtain unique static embeddings for each word, much like an NNLM approach.

> [!NOTE]
> When each word or data point has a single unique embedding vector, this is called a **static embedding**.


Word2Vec differs from an NNLM in two major ways:

1. **model architecture**: Word2Vec has two main approaches it can use to learn an embedding matrix:
	- **NNLM approach**: uses NNLM for training on next-word prediction, which takes in one-hot encoded skip-gram or CBOW samples and then learns the embedding matrix as a byproduct.
	- **SGNS + NNLM approach**: opts for a two-tiered approach where it first trains the embeddings via skip-gram with negative sampling, and then uses an NNLM to train on next-word prediction.
2. **supervised data collection approach**: For both model architectures, Word2Vec generates $w$ training samples per window, and focuses on *surrounding context* rather than *sequential context*, which produces $w$ times as much data compared to an NNLM approach. You have two approaches to this data generation:
	- **skip-gram**: treat the surrounding context words as input, and the word in the center of the window as the supervised label.
	- **continuous bag of words**: treat the word in the center of the window as the input, and form pairs with all the possible combinations of the surrounding context words as the supervised label.

> [!IMPORTANT]
> So basically, the effectiveness of Word2Vec comes not from the model architecture that generates the embedding matrix, but rather the quantity and quality of data it ingests via skip-gram and CBOW techniques.

#### **skip-gram** and CBOW

**CBOW (Continuous Bag of Words)** and **Skip-gram** are two neural network training techniques from the _Word2Vec_ approach that work in opposite directions to learn word embeddings 

- **CBOW (Continuous Bag of Words):** Uses surrounding **context words** as inputs to predict a single **center target word**. For example, given the surrounding words _fox_ and _over_, the model predicts the center word _jumps_:

![](https://i.imgur.com/xea4HgU.jpeg)


- **Skip-gram:** Reverses this setup by taking the **center word** as the context input and predicting the surrounding **target words** 


**skip-gram details**

When using skip-grams to set up data pairs, it works like so:

1. Create a window size of odd size $w$, choose the middle word as the input word.
2. Create multiple pairs using every other word captured within the window as the output word.
3. Slide the window across the entire training set of text to get all your skip gram pairs.

For a training corpus of $x$ words, you'll have give or take $wx$ supervised label data pairs to train on!


![](https://i.imgur.com/q0VsMUc.jpeg)

Here's another example of how skip-grams creates training labels:

![](https://jalammar.github.io/images/word2vec/skipgram-sliding-window-4.png)



#### **architecture with NNLM**
***
When using the NNLM approach for learning word embeddings, we use a deep fully connected neural network for learning Word2Vec representations, where given an input one-hot encoded word or a one-hot encoded n-gram, we try to predict the context around that word by setting up supervised pairs via skip-gram or CBOW and then try to predict the next word given that input.

So here are the steps:

1. Generate supervised training pairs via CBOW to predict n-grams (where $n$ is the window size)
2. one-hot encode the surrounding $n-1$ context words in a training sample and concatenate them together as input into the NNLM
3. Feed forward through an embedding layer and a softmax output layer of dimensionality $N$, which is the vocabulary size.
4. backprop
5. The embedding matrix (weights matrix between input layer and embedding layer) will now have trained weights that can be used to create embeddings.

Here is the architecture:

- **layer 1 - input layer** is the concatenated one-hot encoded representations of an n-gram with dimensionality $N$ in a dictionary with $N$ words.
- **layer 2 - embedding layer**: linear layer with linear activation function, with dimensionality $d$ to represent a $d$ dimensional embedding (hyperparameter)
- **layer 3 - hidden layer**: layer with nonlinear activation function
- **layer 4 - output classification layer**: softmax layer of dimensionality $N$ to represent the probability of the next word. The node with the highest probability represents the index of the word in the dictionary that the model predicted as part of the context.

![](https://i.imgur.com/wMU605a.jpeg)

> [!NOTE]
> This is a pretty simple neural network. So the effectiveness of Word2Vec comes from how we set up the data, meaning the skipgram pairs and the continuous bag of word pairs for putting in an input word and then getting and predicting the output word.

After you train the network on skip-gram or CBOW pairs, now the embedding matrix of weights is located between the input layer and embedding layer, and that's the trained matrix you can use to convert one-hot encoded vectors into semantic embeddings.

**NNLM with skip-gram**




#### Skip-gram with negative sampling

The third layer in an NNLM is very computationally expensive. Follow this logic:

1. Say you have embedding dimensionality $d$, which is the number of nodes in the embedding layer.
2. Say you have dictionary size $x$, which means the softmax output layer will have $x$ nodes.
3. Thus the third step, projecting to the softmax layer, is very expensive because it requires computation with $dx$ weights.

The third step is very expensive from a computational point of view – especially knowing that we will do it once for every training sample in our dataset (easily tens of millions of times). We need to do something to improve performance.

One way is to split our target into two steps:

1. Generate high-quality word embeddings (Don’t worry about next-word prediction).
2. Use these high-quality embeddings to train a language model (to do next-word prediction).

We can accomplish step 1 with **skip-gram with negative sampling**, also known as SGNS.

To generate high-quality embeddings using a high-performance model, we can switch the model’s task from predicting a neighboring word:



![](https://i.imgur.com/CfgNwPW.jpeg)

Rather than computing a softmax over an entire vocabulary of tens of thousands or millions of words on every step, SGNS contrasts real neighboring word pairs (**positive examples**) against randomly drawn non-neighbor words (**negative examples**) using logistic regression ([noise-contrastive estimation](http://proceedings.mlr.press/v9/gutmann10a/gutmann10a.pdf)).

This simple switch changes the model we need from a neural network, to a logistic regression model – thus it becomes much simpler and much faster to calculate.

We still use skip-gram for dataset generation, but the labels become binary classification via logistic regression:

- `1`: predicts positive if the words are neighbors.
- `0`: predicts negative if the words are not neighbors.

![](https://i.imgur.com/fdYLAYl.jpeg)


> [!WARNING]
> This can now be computed at blazing speed – processing millions of examples in minutes. But there’s one loophole we need to close. If all of our examples are positive (target: 1), we open ourself to the possibility of a smartass model that always returns 1 – achieving 100% accuracy, but learning nothing and generating garbage embeddings.


To address this, we need to introduce _negative samples_ to our dataset – samples of words that are not neighbors. Our model needs to return 0 for those samples. Now that’s a challenge that the model has to work hard to solve – but still at blazing fast speed.

For each sample in our dataset, we add a corresponding **negative sample**, which has the output word randomly sampled from the dictionary (and not in the window).

![](https://jalammar.github.io/images/word2vec/skipgram-with-negative-sampling.png)


**training process**

Here is the preprocessing steps

1. **preprocess text**: Before the training process starts, we pre-process the text we’re training the model against. In this step, we determine the size of our vocabulary (we’ll call this `vocab_size`, think of it as, say, 10,000) and which words belong to it.
2. **determine embedding size**: At the start of the training phase, we create two matrices – an `Embedding` matrix and a `Context` matrix. These two matrices have an embedding for each word in our vocabulary (So `vocab_size` is one of their dimensions). The second dimension is how long we want each embedding to be (`embedding_size` – 300 is a common value, but we’ve looked at an example of 50 earlier in this post).

Now from this we have two important matrices we create and randomly initialize, but we will learn them later.

Each matrix has dimensions $v \times d$, where $v$ corresponds to the vocab size, and $d$ corresponds to the embedding dimensionality:

- **Embedding matrix**: embeds input words in training pairs. 
	- This is what we want to learn via training.
- **Context matrix**: embeds context words in training pairs. 
	- This is discarded after training.

![](https://jalammar.github.io/images/word2vec/word2vec-lookup-embeddings.png)

Now for every training pair, here is how feedforward and backprop works:

1. SGNS computes their dot product and passes it through a [sigmoid](https://jalammar.github.io/feedforward-neural-networks-visual-interactive/#sigmoid-visualization) function to produce a score between `0` and `1`. For the sake of mathematical notation, let the following:
	- $e_i$: the current input embedding calculated from the embedding matrix.
	- $c_{i,j}$: the $j$th context embedding associated with the $e_i$ training sample.

$$\text{score} = \sigma(e_i \cdot c_{i, j})$$

2. The score is compared to the true label to get an error

$$error = target - score$$

![](https://jalammar.github.io/images/word2vec/word2vec-training-error.png)


3. Update the model parameters via gradient descent, which will improve the input embeddings and context embeddings that were used in that feed-forward setp.

![](https://jalammar.github.io/images/word2vec/word2vec-training-update.png)

**hyperparameters**

here is how the different hyperparameter values work in context:

- **Window size:** Smaller windows (such as `2` to `15`, with `5` as the [Gensim](https://radimrehurek.com/gensim/) default) capture syntactic interchangeability and local grammar (where even antonyms share contexts), whereas larger windows (`15` to `50+`) capture broader topical relatedness.
    
- **Number of negative samples ($k$):** Typically `5` to `20` on smaller corpora and `2` to `5` on massive corpora (`5` is the Gensim default).


### Glove






## RNNs

### intro RNNs

[**Recurrent neural networks**](https://developers.google.com/machine-learning/glossary#recurrent-neural-network) provide more context than N-grams. A recurrent neural network is a type of [**neural network**](https://developers.google.com/machine-learning/glossary#neural-network) that trains on a sequence of tokens and has **sequential memory**, also called **hidden state**, which makes it well suited for these tasks:

- **time series**: the more past data you have in a time series, the better it can predict the next entry in the time series.
- **natural language**: Natural language follows a sequence, so Rn's are good at tasks that require sequential memory.
	- For example, a recurrent neural network can _gradually_ learn (and learn to ignore) selected context from each word in a sentence, kind of like you would when listening to someone speak. 
	- A large recurrent neural network can gain context from a passage of several sentences.


> [!NOTE]
> Which is better? RNNs or Transformers?
> ***
> Although recurrent neural networks learn more context than N-grams, the amount of useful context recurrent neural networks can intuit is still relatively limited. 
> 
> Recurrent neural networks evaluate information "token by token." In contrast, large language models—the topic of the next section—can evaluate the whole context at once.


Recurrent neural networks are particularly useful for evaluating sequences, so that the hidden layers can learn from previous runs of the neural network on earlier parts of the sequence.

Here are some of the attributes of RNNs:

- **encode hidden state that acts as "memory"**: RNNs maintain a hidden state for each processing layer called a **cell**, which gets updated sequentially with every new training sample, having an effect of "remembering" the previous training samples.
- **each cell outputs a hidden state and cell output for a timestamp**: given 1) the current timestep input and 2) the previous cell's hidden state the RNN produces 3) the cell's current hidden state and 4) the cell output for the current time step.



#### Sequence to sequence notation

RNNs are **sequence to sequence** models, meaning that they take in a sequence $x$ as input and then output a sequence $y$, and the length of the sequences can be different.

here are some use cases:

- **speech recognition**: input $x$ is binary speech data, output $y$ is a sequence of words/tokens.
- **music generation**: input $x$ is an empty sequence, output $y$ is a sequence of midi data.
- **sentiment classification**: input $x$ is a sequence of tokens, output $y$ is a positive sentiment rating from 1-5.
- **machine translation**: input $x$ is tokens from one language, output $y$ is a sequence of tokens in another language.
- **named entity recognition**: input $x$ is a sequence of tokens, output $y$ is a subset of that sequence of tokens.
	- Purpose is to find named entities and proper nouns within a sentence.
	- sequence length $T_x$ and $T_y$ are the same across all training samples.


![](https://i.imgur.com/HQM1idX.jpeg)


The notation is as follows, where we use angle brackets like `<t>` to refer to data at a timestep and parenthesis like `(i)` to refer to a training sample.

- $T_x$: the length of the input sequence
	-  $T_x^{(i)}$: the length of input sequence of the $i$th training sample
- $T_y$: the length of the output sequence
	-  $T_y^{(i)}$: the length of output sequence of the $i$th training sample
- $x^{<t>}$: the input data at the $t$th timestep. 
	- $x^{<t>(i)}$: the input data at the $t$th timestep of training sample $i$
- $y^{<t>}$: the output data at the $t$th timestep
	- $y^{<t>(i)}$: the output data at the $t$th timestep of training sample $i$

> [!IMPORTANT]
> The important rule you must understand when it comes to the dimensionality of a time step value is that the time step value in a sequence must have the same dimensionality across all training samples and across all time steps. 
> 
> But the actual sequence length can differ because the only thing the sequence length of a training sample changes is how many times you recalculate the cell.

- All $x^{<t>}$ must have the same dimension across all training samples, but $T_x^{(i)}$ can differ across training samples.
- All $y^{<t>}$ must have the same dimension across all training samples, but $T_y^{(i)}$ can differ across training samples.

Let's explore an example with named entity recognition using this problem scoping:

1. Let $T_x = T_y$
2. $x$ should be the original sequence of tokens (the sentence), where every $x^{<t>}$ is a token.
3. $y$ should be a binary classification sequence where the positive class predicts the time step $t$ being a proper noun:
	- If $y^{<t>} = 0$, then that means the RNN predicts the token $x^{<t>}$ to not be a proper noun (no named entity)
	- If $y^{<t>} = 1$, then that means the RNN predicts the token $x^{<t>}$ to be a proper noun (recognized named entity)


![](https://i.imgur.com/dsPocYV.jpeg)



#### **architecture**

To understand the architecture of an RNN, we should compare it to why it wouldn't work with an ANN architecture, for two reasons:

1. **input and output sequence lengths vary across training samples**: training samples can have different input and output lengths, so a fixed ANN architecture can't handle those kinds of varying node sizes.
	- You could try to mitigate with padding to match the largest sequence size for both input and output, but that would just leave a bunch of sparse nodes and be computationally expensive.
2. **doesn't generalize, overfits on order**: ANNs will overfit on the order a time step value appears within a sequence, and will not generalize to other orderings.
	- Using a feature sharing like in CNNs can significantly reduce the number of parameters in your model. That's what we will do in RNNs.



![](https://i.imgur.com/0NwoT7x.jpeg)

For good sequence modeling, we have to satisfy 4 criteria:

1. Handle sequences of any length
2. Track long-term dependencies
3. Maintain sequence information
4. Share weights across the sequence

So to accomplish this, we design an RNN as a repeated sequence of **cells**, where each cell takes in an input state and previous cell's hidden state and uses that to compute the new hidden state. 

![](https://github.com/amanchadha/coursera-deep-learning-specialization/raw/master/C5%20-%20Sequence%20Models/Notes/Images/02.png)

You have one cell architecture, but the inputs to the cell and outputs from the cell are different each time, and define a recurrence relation to facilitate repeated calculations of cells.

> [!NOTE]
> When running a RNN on a sequence like a time series, you feed in each time step sequentially into the network, and the outputs from each hidden layer carry over to the next feed forward to the network with the input being the next time step in the sequence.


#### Math formalism

##### Most basic formalism

Let's explore an example of trying to predict the next word in a sentence.

The first thing you'll do in preprocessing is to tokenize the input sequence, convert each token into a word embedding.

Here is the important notation of calculations within a single **cell** (calculations on a single time step in the sequence).

- $x_t$: input at time step $t$. This can be a vector or scalar.
	- $x_1$: corresponds to the first value in the sequence.
- $h_{t-1}$: hidden state calculated from previous time step $t$. This can be a vector or scalar.
	- $h_0$: corresponds to the initial hidden state, which we set to either zero or the zero vector initially (because of we add hidden state to step input)

Then here is a high level overview covering the calculations of a single step in order to get the output and the next hidden state to feed into the next time step:

1. Combine $x_t$ and $h_{t-1}$ together by adding them, then put them into a $\tanh$ function.

![](https://i.imgur.com/DOQrA2N.jpeg)

2. The output of that function is the new hidden state $h_t$, which will then be used in the feed forward of timestep $x_{t+1}$.

$$h_t = \tanh(h_{t-1} + x_t)$$


> [!NOTE]
> Why $\tanh$?
> ***
> Because the $\tanh$ function squeezes values between -1 and 1, which eliminates the vanishing gradient problem that would either be caused by sigmoid.

##### Generalized to weights and bias

You can also add a weight matrix and bias vector to all inputs of the cell, which are shared weights across all cells, tweaked through backpropagation.

When adding a weight and bias, here is how it works:

- $W_h$: a weight matrix attached to the hidden state of a cell, so that's a set of parameters you can learn to control how much a hidden state of a specific cell contributes to the sequence.
- $W_x$: a weight matrix attached to the input of a cell, so that's a set of parameters you can learn to control how much an input at a specific time step contributes to the sequence.
- $b$: bias for the cell.
![](https://i.imgur.com/qlzrF86.jpeg)

$$h_t = \tanh(w_h \cdot h_{t-1} + w_x \cdot x_t + b)$$

##### Alternate formalism 

For an input time step $x^{\langle t \rangle}$ and previous cell's hidden state $a^{\langle t - 1 \rangle}$, an RNN calculates hidden state $a^{\langle t \rangle}$ and cell output $y^{\langle t  \rangle}$:

![](https://i.imgur.com/xrcbLJt.jpeg)
Each arrow represents a weight:

- $W_{aa}$: The arrows going from a connecting activation $a^{<t>}$ to another recurrent cell are denoted the weights matrix $W_{aa}$
- $W_{ax}$: The arrows connecting the input $x^{<t>}$ to the recurrent cell are denoted as $W_{ax}$
- $W_{ya}$: The arrows going to the output $\hat y^{<t>}$ are denoted as the weight matrix $W_{ya}$


![](https://i.imgur.com/uqHTvNH.jpeg)


We also do the following things:

1. We initialize the initial hidden state $a^{<0>}$ to the zero vector.
2. We give each output calculation its own bias, meaning we have two biases:
	- $b_a$ represents the bias for calculating the hidden state  $a^{<t>}$
	- $b_y$ represents the bias for calculating the output  $y^{<t>}$
3. set $g_1$ as the activation function of choice to calculate the hidden state $a^{\langle t \rangle}$. This is usually $\tanh$.
4. set $g_2$ as the activation function of choice to calculate the output state $y^{\langle t \rangle}$. This can be $\tanh$ or sigmoid, or even softmax.

Here are the formulas we get to calculate hidden state $a^{\langle t \rangle}$ and cell output $y^{\langle t  \rangle}$ for each cell:

$$  
a^{<t>} = g_1(W_{aa}a^{<t-1>} + W_{ax}x^{<t>} + b_a)  
$$

$$  
\hat y^{<t>} = g_2(W_{ya}a^{<t>} + b_y)  
$$

And then here is an example of a simple RNN cell using this formalism:


![](https://i.imgur.com/YD85jrB.jpeg)

##### Simplified RNN notation

We want to simplify the mathematical formalism of an RNN cell to be the following:

- $W_a$: represents the weights matrix you multiply by to result in the dimensions of the hidden state $a^{\langle t \rangle}$
- $W_y$: represents the weights matrix you multiply by to result in the dimensions of the output state $y^{\langle t \rangle}$

Here are the steps to do it and the formulas we get:

1. Concatenate the matrices $W_{aa}$ and $W_{ax}$ horizontally (hstack) to form the matrix $W_{a}$:

$$W_{a} = [W_{aa} | W_{ax}]$$

2. Concatenate previous hidden state $a^{<t-1>}$ and input step value $x^{<t>}$ vertically (vstack) and then multiply by $W_a$:

$$  
a^{<t>} = g_1(W_{a}[a^{<t-1>}, x^{<t>}]  + b_a)  
$$

**example**

Let's go into depth with this example to see how the dimensions work out.

First, understand the three vector dimensions you're dealing with depending on the input and output sequence time step dimensionality and the dimensionality you choose for the hidden state:

- $a^{<t>}$: for the hidden state, we choose the dimensionality as that controls the dimensionality and complexity of the memory information it records. 
	- For this example, we choose it to be a 100 dimensional vector - e.g. dimensions (100, 1).
- $b_a$: the bias for the calculation of $a^{<t>}$ needs to be of the same dimension as $a^{<t>}$, so in this case, it would have dimensionality (100, 1)
- $x^{<t>}$: for the input time step, the dimensionality is say (10000, 1), which could represent an audio sample at a specific timestamp, with 10kHz.
- $y^{<t>}$: for the output time step, the dimensionality is say (200, 1), which could represent an compressed audio sample at a specific timestamp, with 200 Hz.
- $b_y$: the bias for the calculation of $y^{<t>}$ needs to be of the same dimension as $y^{<t>}$, so in this case, it would have dimensionality (200, 1)

Now we can understand how the original formalism works out:

- $W_{aa}$: should have dimensions (100, 100) so that when transforming $a^{<t - 1>}$, the result is a (100, 1) transformed vector.
- $W_{ax}$: should have dimensions (100, 10000) so that when transforming $x^{<t>}$, the result is a (100, 1) transformed vector.



Now let's formalize this using variables:

- Let the hidden state $a^{<t>}$ have dimensions $a_d \in \mathbb{N}: (a_d, 1)$
- Let the input time step $x^{<t>}$ have dimensions $x_d \in \mathbb{N}: (x_d, 1)$
- Let the output time step $y^{<t>}$ have dimensions $y_d \in \mathbb{N}: (y_d, 1)$
- Let $W_{aa}$ have dimensions $(a_d, a_d)$
- Let $W_{ax}$ have dimensions $(a_d, x_d)$
- Let $W_{ya}$ have dimensions $(y_d, a_d)$
- Let the bias $b_a$ have dimensions $(a_d, 1)$
- Let the bias $b_y$ have dimensions $(a_y, 1)$

Now the math of the new formalism would be like so:

- $W_a$: has dimensionality $(a_d, a_d + x_d)$
- $[a^{<t-1>}, x^{<t>}]$ has dimensionality $(a_d + x_d, 1)$
- $W_y$: has dimensionality $(y_d, a_d)$, where we just change the notation, not the actual matrix.


![](https://i.imgur.com/lf95yfj.jpeg)


![](https://i.imgur.com/UeFE3Ap.jpeg)


#### backpropagation through time

We can use simple crossentropy loss for a binary classification output sequence:

For the loss, we have to calculate the loss for every single timestep.

$$  
L^{<t>}(\hat y^{<t>}, y^{<t>}) = - y^{<t>} \ln{\hat y^{<t>}} - (1 - y^{<t>}) \ln(1 - \hat y^{<t>})  
$$

The loss for a single training sample is just the sum of all the losses across all time steps when comparing $y^{(i)}$ and $\hat y^{(i)}$

$$  
L(\hat y, y) = \sum_{t=1}^{T_y} L^{<t>}(\hat y^{<t>}, y^{<t>})  
$$
Now for backpropagation, you start at the last cell, and then backpropagate the error through all the way to the first timestamp.

> [!NOTE]
> Since you start calculating the error at the cell from the last timestep, run backpropagation on that, and then repeat for all previous cells one by one until you reach the first one, that is called **backpropagation through time**.

#### **short-term memory problem** and vanishing gradients


Mathematically, RNNs can suffer from either the **vanishing gradient problem** or the **exploding gradient problem** when trying to update the hidden state, and which problem you run into depends on the value of $W_{aa}$

- **Exploding gradient problem**: If $W_{aa} > 1$, then the final raw activation output will have a value of $W_{aa}^{T_y}$, which is exponential growth, which makes the gradients absolutely huge.
	- **How to solve**: use **gradient clipping** to have a max bound for the gradient, and if the gradient is above that, then you round down to that max bound.
- **Vanishing gradient problem**: If $W_{aa} < 1$, then the final raw activation output will have a value of $W_{aa}^{T_y}$, which is exponential decay, which makes the gradients small.
	- **How to solve**: can't solve. Use LSTM or GRU to handle long-term dependencies.

> [!NOTE]
> This short-term memory problem is caused by the vanishing gradient problem, because as you back-propagate throughout the time steps, the gradient becomes smaller and smaller, thus the updates in the weights for the first few time steps are negligible when compared to the last few time steps.

> [!NOTE]
> During **Backpropagation Through Time (BPTT)**, the error signal from _"was"_ has to travel backward through 15 matrix multiplications and 15 $\tanh$ derivatives. Because $\tanh'(z) \le 1$ and repeated multiplications by weights $<1$ shrink exponentially, the gradient becomes effectively zero before reaching _"cat"_. 
> 
> The effect? The network literally cannot connect the error at _"was"_ to the subject _"cat"_.


**short-term memory problem**

A main problem arising in RNNs is **short-term memory**, where newer training samples influence the hidden state much more than past training samples, causing general "memory loss" or in the context of natural language, "context loss."

> [!NOTE]
> Basically, the short-term problem caused by vanishing gradient descent is what prevents RNNs from learning long-term dependencies and maintaining them in context, which causes it to suck at stuff like grammar.


As the RNN processes more steps, it has trouble retaining the information from the previous steps and training samples.


![](https://i.imgur.com/lddodkQ.jpeg)

LSTMs and GRUs aim to solve this problem of vanishing gradient descent as to give RNNs the computation 


#### RNNs vs LSTM vs GRUs

To mitigate the short-term memory problem, we created two types of RNNs, both of which implement a mechanism called **gates**, which allows them to learn long-term dependencies in a sequence by choosing how to modify the hidden state based on deciding which information is important to keep or throw away.


- **LSTM**: long short-term memory network, has a cell state and three gates used to control the values of the hidden state and cell state outputted from each cell.
- **GRU**: gated recurrent units, has no long-term cell state, and only uses two gates to update the hidden state.

![](https://i.imgur.com/co6Lpxg.jpeg)


here is how they stack up against each other:

- **RNNs**: short-term memory but faster computation
- **LSTM and GRU**: long-term memory but slower

Here are the important mathematical differences GRU and LSTM have over a basic RNN:

- **cell memory**: both LSTM and GRUs have a concept of "cell memory", even if GRU just mocks it out through controlling gates.
- **learned gates**: both LSTM and GRUs have gates with learnable parameters, where each gate has a weight and bias that are learned through backprop through time. The gates are what control the cell memory.

![](https://i.imgur.com/RGcTCob.jpeg)



![](https://i.imgur.com/YwoLKAo.jpeg)

#### LSTM vs GRU

LSTM are the previous older, more complicated models, while GRUs are newer and simpler because they have fewer calculations.

In some different use cases, either one of these will win out over the other, but for the most part they have similar performance.
#### Different RNN architectures

Based on sequence length, there are three different types of RNN architectures along with their mathematically scoped formalism:

- **many to many:** Where both the input and output have multiple timesteps

$$T_x \ge 1, T_y \ge 1$$

- **many to one:** A sequence of input data produces a single output, like text sentiment analysis. Only the last timestep produces an output.


$$T_x \ge 1, T_y = 1$$

- **one to many:** The input goes into the network for only the first time step, and the input at each time step will just be the output from the last time step

$$x^{<t>} = y^{<t-1>}$$


![](https://i.imgur.com/jiu25Lv.jpeg)


Here are the use cases of each type of architecture:

- **many to many**: when one sequence with nontrivial length gets processed into an output sequence of nontrivial length.
	- **text generation**: Given an input sequence of tokens, produces an output sequence of tokens.
	- **named-entity recognition**: Given an input sequence of tokens, produces an output sequence of binary classification values where a zero represents an improper noun and a one represents a proper noun.
- **many to one**: input sequence data gets processed and only the last cell has an output $y^{<T_y>}$
	- **binary classification and sentiment classification**: given an input sequence of tokens, classifies as 0 or 1 (positive or negative)
	- **rating**: given an input sequence of tokens matching a movie review, returns a number 1-5.
	- **machine translation**: translates from one language to another by trying to encode semantic meaning via an encoder RNN passing an output context vector to a decoder RNN as input, which then produces an output sequence of tokens in the translated language.
 - **one to many**: single input value gets processed to become an output sequence.
	 - **music generation**: given a single input like music genre or artist, it then outputs a sequence of midi data.

#### Limitations of RNNs

Here are the limitations of RNNs:

- **token by token processing**: slower than transformers because RNNs cannot be parallelized. They can only process input sequentially, token by token.
- **suffer vanishing gradient problem**: the gradient becomes small after repeated fractional multiplication, and becomes very slow to train.
- **small context - short term memory problem**: still have less context than transformers, because it suffers from the short-term memory problem of RNNs.
- **no future-looking information**: unlike transformers or bidirectional RNNs, unidirectional traditional RNNs only update hidden state with respect to past cells, which means they don't pull context from future time step sequences, which leads to worse context and predictions.

### RNNs as language models


To model a recurrent network as a language model for text generation, the architecture is a one-to-many model (see [[#Sequence to sequence notation]]) where we just copy the output from the previous timestep and use that as input for the next timestep, to model auto-regressiveness.

Here are the rules:

1. **output sequence probability distribution**: Each output timestep outputs a softmax probability for the next most likely token given the previously outputted tokens.
2. **model autoregressive behavior**: $x^{\langle t \rangle} = \hat y^{\langle t - 1 \rangle}$ is the formula that models autoregressive behavior, where each cell's input $x^{\langle t \rangle}$ is the previous cell's output  $y^{\langle t - 1 \rangle}$, and first time step will have $a^{\langle t \rangle} = x^{\langle t \rangle} = \vec 0$

Another way to think about how this models a language model is that $Y^{\langle t \rangle}$ models the probability distribution of observing a sequence of tokens like so, and then you sample from $Y^{\langle t \rangle}$ to get the cell output (and next input token) $\hat y^{\langle t  \rangle}$

$$Y^{\langle t \rangle} = P(\hat y^{\langle t  \rangle} | \hat y^{\langle t - 1 \rangle}, \hat y^{\langle t - 2 \rangle} \cdots \hat y^{\langle 1 \rangle})$$

![](https://i.imgur.com/7mas5Xa.jpeg)

#### **training and backpropagation**

then to train this RNN as a language model, we simply backpropagate with the error being the crossentropy loss for softmax:


![](https://i.imgur.com/FZxUBlP.jpeg)

#### Random sampling to generate words

To make this more GPT-like, instead of choosing the next most likely word as the $\hat y^{\langle t \rangle}$ as the predicted output at each time step, you can generate even more interesting sequences by opting for a probabilistic rather than inherently deterministic approach, by randomly sampling according to the softmax distribution output of $\hat y^{\langle t \rangle}$.

Basically the way we generate sequences differs from training and inference:

- **training**: to train a language model, the task is to pick $\max \hat y^{\langle t \rangle}$ to always pick the next most likely word, which trains the model to learn likely probability distributions for sequences of words.
- **inference**: To generate more interesting and creative sequences, random sampling a sequence from a trained RNN lets us randomly choose a value according to the probability distribution output of $\hat y^{\langle t \rangle}$ instead of being deterministic. 
	- This only works after training, where a probability distribution of a word given a previous sequence is actually representative and good.

> [!NOTE]
> This is basically the beginning of how transformers and stuff work, basically. Instead of being deterministic and always choosing the next best word, you tweak things with temperature and top p to sample from a probability distribution.

Here is how the inference with random sampling works:

1. The first cell calculation runs with hidden state $a^{\langle 1 \rangle} = \vec 0$ and input time step $x^{\langle 1 \rangle} = \vec 0$, which then outputs a softmax probability distribution $\hat y^{\langle 1 \rangle}$.
2. $\hat y^{\langle 1 \rangle}$ is randomly sampled and that becomes the value of $x^{\langle 2 \rangle}$, and then the formula repeats:

$$x^{\langle t \rangle} \sim \hat y^{\langle t -1 \rangle}$$
3. Continue this recurrence relation until the sampled $x^{\langle t \rangle}$ equals the `<EOS>` token, which signals that the sequence should end.

#### Autoregressive encoder-decoder for machine translation

An **RNN-based autoregressive encoder-decoder** is a sequence-to-sequence architecture that reads an input sequence with one [recurrent neural network (RNN)](https://learn.deeplearning.ai/courses/how-transformer-llms-work/lesson/lbu6s/understanding-language-models%3A-encoding-and-decoding-context-with-attention) (the **encoder**) and generates an output sequence one token at a time with another RNN (the **decoder**).

This type of network is used for **machine translation** to capture context in one language to effectively translate it to another. 

> [!NOTE]
> The encoder and decoder are essential for machine translation so that we get full context of the input language to translate before we translate it, which will not work with the original "generate as you go" architecture of a normal RNN.

here's how the two components work:

- **Encoder (reading and summarizing):** Takes input embeddings (such as static [Word2Vec](https://learn.deeplearning.ai/courses/how-transformer-llms-work/lesson/ch1aa/understanding-language-models%3A-\(word\)-embeddings) vectors) step by step and updates a **hidden state** that carries memory of earlier tokens. 
	- In the basic setup without attention, its final hidden state acts as a single **context embedding** summarizing the whole input.
	- The encoder has a **many to one** architecture, where it outputs a **context embedding** $y^{\langle T_y \rangle}$ at the final timestep. 
    
- **Decoder (generating step by step):** Starts from that context embedding and generates output tokens one at a time in an autoregressive manner.
	- **Autoregressive** means each newly generated token (like `"Ik"`) is fed back in as an input to help generate the next token (like `"hou"`).
	- The decoder has a **one to many** architecture, where it takes the **context embedding** as input, and then outputs a sequence of tokens.

So basically here's the high level process:

1. Input sequence $x$ in language 1 gets tokenized
2. Encoder with many-to-one architecture processes input sequence $x$, outputs the **context embedding** as the single output value.
3. Decoder with one-to-many architecture takes in the context embedding as input, produces output sequence as tokens in language 2.


![](https://i.imgur.com/T6a2kXb.jpeg)



![](https://i.imgur.com/MpTHMgr.jpeg)


1. The input sentence is tokenized via some static embedding model (e.g. word2vec)
2. The encoder RNN processes the input tokens and outputs a **context embedding**, which is a single embedding design to represent semantic meaning of the entire sentence input.
3. The decoder takes the context embedding as input, and then outputs the most likely next token based on that.
4. The output token is then embedded via the static embedding model and is appended as a new token embedding to the end of the input.
5. This **autoregressive** cycle repeats until the output token is the "end" token.



![](https://i.imgur.com/yDesz9w.jpeg)




### LSTM

LSTM has these components in each cell:


![](https://i.imgur.com/Bd7tr5Z.jpeg)


Each gate uses a sigmoid activation function, which squeezes the output between 0 and 1, which is useful because 0 can eliminate the influence of any gate and prevent certain values from updating the cell state, which is semantically "forgetting."

- **cell state**: think of this as the memory of a network, where the cell state is a shared component across all cells, and only gates can modify the cell state.
- **forget gate**: represents what percentage to remember of the previous cell state, calculated as a function of the hidden state and input time step.
	- The closer the output value is to 0, then it forgets the information more
	- the closer the output value is to 1, it remembers it more.
- **input gate**: calculates what percentage of the candidate value (normal RNN cell output) should be remembered (how much to update cell state by).
- **output gate**: decides what the next hidden state should be, calculates $h_t$.




Here is all the notation before we go in with the calculation:

- $i_t$: input gate output, calculated as $i_t = \sigma(h_{t-1} + x_t)$
- $c_{t-1}$: the cell state from the previous cell
- $\hat c_t$: the candidate value to be the new cell state, which is the normal RNN output from a cell, calculated as $\hat c_t = \tanh(h_{t-1} + x_t)$
- $f_t$: the forget gate output, calculated via $f_t = \sigma(h_{t-1} + x_t)$
- $o_t$: the output gate output, calculated via $o_t = \sigma(h_{t-1} + x_t)$

So here are the steps for a cell, which calculates these values we need to continue the feed forward: 

- $c_t$: the new cell state outputted from the cell
- $h_t$: the new hidden state outputted from the cell.


![](https://i.imgur.com/YUyMpZS.jpeg)


So:

1. Calculate the forget gate output from the input vector and hidden state vector.

$$f_t = \sigma(h_{t-1} + x_t)$$


2. Calculate the input gate output via sigmoid and the candidate value via tanh of the concatenated input and hidden state vectors:

$$i_t = \sigma(h_{t-1} + x_t)$$
$$\hat c_t = \tanh(h_{t-1} + x_t)$$

3. Calculate the new cell state $c_t$ as a weighted average of the previous cell state weighted by the forget gate output, and the candidate value $\hat c_t$ weighted by the input gate output.

$$c_t = f_t \times c_{t-1} + i_t \times \hat c_t$$
4. Calculate the output gate output $o_t$ and then use that to calculate the new hidden state value $h_t$:

$$o_t = \sigma(h_{t-1} + x_t)$$
$$h_t = o_t \times \tanh(c_t)$$

#### Alternative notation

Here is how we describe the alternative notation of a LSTM

- $c^{\langle t \rangle}$ is the memory cell state
- $c^{\langle t - 1 \rangle}$ is the previous memory cell state
- $a^{\langle t \rangle}$ is the hidden state
- $a^{\langle t - 1 \rangle}$ is the previous hidden state
- $\tilde c^{\langle t \rangle}$ is the candidate for replacing the previous cell memory to become the new cell memory.
- $\Gamma_u$ is the **update gate**, which decides whether the cell memory  $c^{\langle t \rangle}$ should be updated or not with the candidate value, working exactly the same as how it does in a GRU.
- $\Gamma_f$ is the **forget gate**, which decides how much the previous cell memory  $c^{\langle t - 1\rangle}$ should be remembered and used to influence the new cell state calculation.

Here are the formula:

1. Calculate candidate cell state $\tilde c^{\langle t \rangle}$:

$$\tilde c^{\langle t \rangle} = \tanh(W_c [a^{\langle t - 1 \rangle}. x^{\langle t \rangle}])$$
2. Calculate the three gates:

$$ \begin{aligned} \Gamma_u &= \sigma\left(W_u \left[a^{\langle t-1 \rangle}, x^{\langle t \rangle}\right] + b_u\right) \\ \Gamma_f &= \sigma\left(W_f \left[a^{\langle t-1 \rangle}, x^{\langle t \rangle}\right] + b_f\right) \\ \Gamma_o &= \sigma\left(W_o \left[a^{\langle t-1 \rangle}, x^{\langle t \rangle}\right] + b_o\right) \end{aligned} $$
3. Calculate the new cell state:

$$
c^{\langle t \rangle} = \Gamma_u * \tilde{c}^{\langle t \rangle} + \Gamma_f * c^{\langle t-1 \rangle}
$$

4. Calculate the new hidden state:

$$a^{\langle t \rangle} = \Gamma_o * \tanh(c^{\langle t \rangle})$$

Here is the diagram and equations:


![](https://i.imgur.com/pE3K2r8.jpeg)
Now it's important to understand the dimensionality of all this new notation:
$c^{\langle t \rangle}, \tilde c^{\langle t \rangle}, \Gamma_u, \Gamma_r, \Gamma_o, a^{\langle t \rangle}$ all have the exact same dimensionality, because they all try to update the same memory cell and same hidden state.

- **Dimensionality intuition**: Think of $c^{\langle t \rangle}$ as a **row of dedicated sticky notes** (one slot per hidden dimension). Dimension 1 might track _"Is the subject singular or plural?"_, Dimension 2 might track _"Are we talking about food/hunger?"_, and Dimension 3 might track _"Are we inside a relative clause (`which...`)?"_.
- **Consequence**: the higher the dimensionality of the cell memory, the more context and long-term dependencies it can encode.

$$\text{for } n \in N: c^{\langle t \rangle}, \tilde c^{\langle t \rangle}, \Gamma_u, \Gamma_r, \Gamma_o, a^{\langle t \rangle} \in \mathbb{R}^n$$

> [!IMPORTANT]
> **Why element-wise multiplication?**
> ***
> So when multiplying any of $c^{\langle t \rangle}, \tilde c^{\langle t \rangle}, \Gamma_u, \Gamma_r$ together, because they all have the same dimensionality, remember that it has to be **element-wise** vector multiplication as to maintain the same dimensions. 

### GRU

While both _LSTMs_ (Long Short-Term Memory) and _GRUs_ (Gated Recurrent Units) were designed to mitigate the vanishing gradient problem found in vanilla recurrent neural networks, they differ in their internal complexity and information flow:

- **Cell State:** 
	- The _LSTM_ maintains a dedicated cell state that acts as a transport highway to carry information across the sequence. 
	- The _GRU_ removes this separate cell state entirely, relying only on the hidden state to transfer information
- **Gating Mechanisms:** 
	- The _LSTM_ utilizes three distinct gates: a **forget gate** (to remove non-relevant data), an **input gate** (to add new information), and an **output gate** (to decide the next hidden state). 
	- In contrast, the _GRU_ uses only two gates: an **update gate** (which combines the functions of the forget and input gates) and a **reset gate** (to determine how much previous information to forget) 

The **Gated Recurrent Unit (GRU)** solves the short-term memory problem with a **persistent memory cell** $c^{\langle t \rangle}$.

In a GRU, the output activation $a^{\langle t \rangle}$ is identical to the memory cell: $a^{\langle t \rangle} = c^{\langle t \rangle}$.

But instead of blindly rewriting the entire state, the GRU uses learned **gates** (vectors of numbers between $0$ and $1$) to act like selective write-protect switches on individual dimensions of the memory vector.


In summary, a GRU is pretty much very similar to an LSTM, except for 3 major differences:

1. **two gates**: has an update gate and a reset gate.
2. **no cell state**: opts for updating the hidden state $h_t$ between each cell, using the update and reset gates to do so. 
3. **faster**: GRUs have less tensor operations than LSTMs, therefore they are slightly faster.

Here are the two gates:

- **update gate**: fulfills the role of the forget gate and input gate, which decides what information to forget and which to remember or update the hidden state with.
- **reset gate**: controls how much past information to forget.


![](https://i.imgur.com/8RSfi0w.jpeg)

Given an input vector $x_t$ and the previous hidden state $h_{t-1}$, the GRU computes the following at each time step $t$:

*   **Update Gate ($z_t$):** Determines how much of the past memory to keep.
    $$z_t = \sigma(W_z \cdot [h_{t-1}, x_t] + b_z)$$

*   **Reset Gate ($r_t$):** Determines how much of the past memory to forget.
    $$r_t = \sigma(W_r \cdot [h_{t-1}, x_t] + b_r)$$

*   **Candidate Hidden State ($\tilde{h}_t$):** Computes the new information to potentially add.
    $$\tilde{h}_t = \tanh(W_h \cdot [r_t * h_{t-1}, x_t] + b_h)$$

*   **Final Hidden State ($h_t$):** The convex combination of the previous state and the candidate state.
    $$h_t = (1 - z_t) * h_{t-1} + z_t * \tilde{h}_t$$

In these equations, $\sigma$ represents the sigmoid activation function, $\tanh$ is the hyperbolic tangent activation function, $W$ represents the learned weight matrices, and $b$ represents the bias vectors. The symbol $*$ denotes element-wise multiplication.

#### Alternative notation

Here is the base notation and digram of how an RNN works:


![](https://i.imgur.com/Kf6gCo5.jpeg)


Here is how we describe the alternative notation of a GRU:

- $c^{\langle t \rangle} = a^{\langle t \rangle}$: we stub out the cell memory $c^{\langle t \rangle}$ as the same thing as the hidden state $a^{\langle t \rangle}$ in a normal RNN. 
	- **notation intuition**: this makes the notation very similar to that of an LSTM, so that's why we use $c^{\langle t \rangle}$, but also because cell memory can also just be considered as hidden state but with extra math operations to control when to remember or forget something.
	- **intuition**: think of the cell memory as a vector of binary numbers answering "yes or no" questions, where 1 is "yes" and 0 is "no". This allows you to store long-term dependencies in the form of booleans.
- $\tilde c^{\langle t \rangle}$ is the candidate for replacing the previous cell memory to become the new cell memory.
	- **intuition**: At every time step, the GRU looks at the current word $x^{\langle t \rangle}$ and the past context, and drafts a **proposed replacement** $\tilde{c}^{\langle t \rangle}$ for every sticky note. It says: _"If we were to overwrite our memory right now based on this new word, here is what the new memory should be."_
- $\Gamma_u$ is the **update gate**, which decides whether the cell memory  $c^{\langle t \rangle}$ should be updated or not.
	- **parameters**: Includes learned parameters $W_{uc}$ and $b_u$ which are learned through backpropagation.
	- **intuition**: picture it as a binary switch. 
		- When $\Gamma_u \approx 1$ (e.g., when reading _"cat"_), the gate opens to **write** the new candidate $\tilde{c}^{\langle t \rangle}$ into memory.
		- When $\Gamma_u \approx 0$ (e.g., while reading filler words _"which already ate..."_), the gate locks. The old memory $c^{\langle t-1 \rangle}$ passes straight through untouched: $c^{\langle t \rangle} \approx c^{\langle t-1 \rangle}$.
- $\Gamma_r$ is the **reset/relevance gate**, which decides how relevant the candidate $\tilde c^{\langle t \rangle}$ is and how much it should influence the update of the cell memory  $\tilde c^{\langle t \rangle}$
	- **parameters**: Includes learned parameters $W_{rc}$ and $b_r$ which are learned through backpropagation.

> [!NOTE]
> In a nutshell, here are the difference between the two gates:
> 
> - $\Gamma_u$ controls **how much of the old state $c^{\langle t-1 \rangle}$ survives** into the final state $c^{\langle t \rangle}$.
> - $\Gamma_r$ controls **how much of the old state $c^{\langle t-1 \rangle}$ is allowed to influence the candidate $\tilde{c}^{\langle t \rangle}$**.


> [!NOTE]
> **Why we need both (something subtle in the lecture):** Suppose Dimension 1 holds _"singular subject"_ (which we want to **keep** via $\Gamma_u \approx 0$), while Dimension 2 holds _"topic = eating"_. 
> 
> 1. Now we hit a period at the end of a sentence or a sudden topic shift, and we want to compute a fresh candidate $\tilde{c}^{\langle t \rangle}$ for a new clause without the old clause's baggage polluting the $\tanh$ calculation. 
> 2. Setting $\Gamma_r \approx 0$ temporarily **blinds** the candidate calculation to $c^{\langle t-1 \rangle}$, turning $\tilde{c}^{\langle t \rangle}$ into a pure function of the current input $x^{\langle t \rangle}$.

Now it's important to understand the dimensionality of all this new notation:

- $c^{\langle t \rangle}, \tilde c^{\langle t \rangle}, \Gamma_u, \Gamma_r$ all have the exact same dimensionality, because they all try to update the same memory cell. 
	- **Dimensionality intuition**: Think of $c^{\langle t \rangle}$ as a **row of dedicated sticky notes** (one slot per hidden dimension). Dimension 1 might track _"Is the subject singular or plural?"_, Dimension 2 might track _"Are we talking about food/hunger?"_, and Dimension 3 might track _"Are we inside a relative clause (`which...`)?"_.
	- **Consequence**: the higher the dimensionality of the cell memory, the more context and long-term dependencies it can encode.

$$\text{for } n \in N: c^{\langle t \rangle}, \tilde c^{\langle t \rangle}, \Gamma_u, \Gamma_r \in \mathbb{R}^n$$

> [!IMPORTANT]
> **Why element-wise multiplication?**
> ***
> So when multiplying any of $c^{\langle t \rangle}, \tilde c^{\langle t \rangle}, \Gamma_u, \Gamma_r$ together, because they all have the same dimensionality, remember that it has to be **element-wise** vector multiplication as to maintain the same dimensions. 

Here are all the equations:

1. **Initialize**

$$a^{\langle t \rangle} = 0 = c^{\langle t \rangle}$$

2. **Reset (Relevance) Gate** (decides how much past memory informs the new candidate):

$$\Gamma_r = \sigma(W_r[c^{\langle t -1 \rangle}, x^{\langle t \rangle}] + b_r)$$

2. **Update Gate** (decides what to overwrite vs. carry forward):

$$\Gamma_u = \sigma(W_u[c^{\langle t -1 \rangle}, x^{\langle t \rangle}] + b_u)$$

3. **Candidate Memory Cell** (proposes new memory values using the gated past):

$$\tilde c^{\langle t \rangle} = \tanh(W_c[\Gamma_r * c^{\langle t -1 \rangle}, x^{\langle t \rangle}])$$
4. **Final Memory Cell & Output Activation** (blends candidate and old memory):

$$ c^{\langle t \rangle} = \Gamma_u * \tilde c^{\langle t \rangle} + (1 - \Gamma_u) * c^{\langle t - 1 \rangle} $$
$$a^{\langle t \rangle} = c^{\langle t \rangle}$$


The final cell memory equation has the intuition of being a bernoulli trial of the update gate distribution. Or in human speak, the effect is so:

- When $\Gamma_u \approx 0$: the cell memory is retained, no updates take place.
- When $\Gamma_u \approx 1$: the cell memory gets updated and replaced with the candidate.

> [!NOTE]
> **Why GRU defeats vanishing gradients and avoids exploding gradients** 
> ***
> Look at the update equation $c^{\langle t \rangle} = \Gamma_u * \tilde{c}^{\langle t \rangle} + (1 - \Gamma_u) * c^{\langle t-1 \rangle}$. When $\Gamma_u \approx 0$, $(1 - \Gamma_u) \approx 1$. That creates an **uninterrupted additive highway** across time:
> 
> $$\frac{\partial c^{\langle t \rangle}}{\partial c^{\langle t-1 \rangle}} \approx 1 - \Gamma_u \approx 1$$

#### GRU calculation example

Let's use this problem formalism:

- Hidden/memory dimension $n_c = 2$ (let's imagine **dim 1 = singular/plural subject**, **dim 2 = current action/topic**).
    
- Input word embedding dimension $n_x = 2$.
    
- Concatenated vector $\bigl[c^{\langle t-1 \rangle}, x^{\langle t \rangle}\bigr]$ has shape $(4 \times 1)$, so every weight matrix $W_u, W_r, W_c$ has shape $(2 \times 4)$, and every bias $b_u, b_r, b_c$ has shape $(2 \times 1)$.



![](https://i.imgur.com/5sLOpA9.jpeg)


### RNNs for image description

RNNs can even be used to explain what an image represents via convolutional feature extraction and then using attention with an LSTM memory cell to output word by word generation of the image explanation.


![](https://i.imgur.com/kXknVu0.jpeg)

### bidirectional RNNs

- **unidirectional RNNs**: each cell calculation only uses calculations from previous cells and current timestep
- **bidrectional RNNs**: include past and forward recurrent components, so it factors in future timesteps into current cell calculations.

Bidirectional RNNs are useful in use cases where future time steps change the semantic understanding of a current timestep, like in grammar of languages.

To achieve this, we have a **forward recurrent** component and a **backward recurrent component**, transforming a unidrectional rnn into an acyclic graph computation:

- **forward recurrent component**: denote $\overrightarrow{a}^{\langle t \rangle}$ as the hidden state calculated from the previous cell, which uses $a^{\langle t - 1\rangle}$ and $x^{\langle t\rangle}$ in the computation.
- **backward recurrent component**: denote $\overleftarrow{a}^{\langle t \rangle}$ as the hidden state calculated from the previous cell, which uses $a^{\langle t + 1\rangle}$ and $x^{\langle t\rangle}$ in the computation.

Then to calculate the output at each time step would include both the forward recurrent component and the backward recurrent component in the calculation:

$$
\hat{y}^{\langle t \rangle} = g\left(W_y \left[\overrightarrow{a}^{\langle t \rangle}, \overleftarrow{a}^{\langle t \rangle}\right] + b_y\right)
$$


> [!NOTE]
> You can also adapt these standard RNN component cell blocks to be LSTM or GRU blocks, the math is the same with the addition of gates, which is easy since gates are self-contained.

### Deep RNNs

Deep RNNs add multiple hidden layers to a cell calculation, basically treating it like a normal neural network for each time step, which then feeds into the next neural network cell calculation.

For example, the following figure shows a recurrent neural network that has 4 layers:

1. Notice that the values learned in the hidden layers from the first run become part of the input to the same hidden layers in the second run. 
2. Similarly, the values learned in the hidden layer on the second run become part of the input to the same hidden layer in the third run. 
3. In this way, the recurrent neural network gradually trains and predicts the meaning of the entire sequence rather than just the meaning of individual words.

![](https://developers.google.com/static/machine-learning/glossary/images/RNN.svg)

Here is the notation:

- $a^{[l]\langle t \rangle}$: hidden state of the cell at timestep $t$ and in layer $l$, and to calculate this, it uses the previous cell calculation vertically (previous layer) and horizontally (previous timestep)


![](https://i.imgur.com/eSLJzFa.jpeg)

$$
a^{[l]\langle t \rangle} = g\left(W_a^{[l]}\left[a^{[l]\langle t-1 \rangle}, a^{[l-1]\langle t \rangle}\right] + b_a^{[l]}\right)
$$


## Transformers

### Intro

Transformers use the technique of self-attention to memorize previous context in parallel and account for that in its computations, which makes it aware of previous context and the semantic meaning of previous tokens. 


![](https://i.imgur.com/dCZlXtR.jpeg)

Here are the main properties of a transformer:

- **Parallel Processing:** Unlike older models that read data one piece at a time, Transformers look at an **entire sequence simultaneously**, and calculate self-attention in parallel.
- **Self-Attention:** This mechanism is the "magic" behind their intelligence. It allows the model to analyze every part of the input and determine how different elements relate to one another, regardless of their distance in a sequence, which is quantified in an **attention score**
- **Encoder-Decoder Architecture:** A Transformer typically consists of two main components
	- **Encoder:** A neural net that converts input text into an intermediate representation. Reads and understands the input text.
	- **Decoder:** A neural net that converts that intermediate representation into useful text. Takes that understanding to generate new, relevant output.

![](https://i.imgur.com/X67Pne0.jpeg)

For example, in a translator:

- The encoder processes the input text (for example, an English sentence) into some intermediate representation.
- The decoder converts that intermediate representation into output text (for example, the equivalent French sentence).

![](https://developers.google.com/static/machine-learning/crash-course/images/TransformerBasedTranslator.png)

> [!WARNING]
> Despite their power, they can be **computationally expensive** to run, struggle with extremely long sequences of data, and are limited to the patterns they have seen during their training process

#### Encoders and decoders

In a transformer, the encoder and decoder serve different roles:  
  

- The **encoder** processes the input text (like an English sentence) to understand its meaning deeply. It consists of multiple layers that help capture complex language features.
- The **decoder** takes the encoded information and generates the output (like translating the sentence into German).


They can work together or separately

  
- **together**: They can work together for tasks like translation or summarization (encoder-decoder models)
- **Encoder-only** architectures map input text into an intermediate representation (often, an [**embedding layer**](https://developers.google.com/machine-learning/glossary#embedding_layer)). Use cases for encoder-only architectures include:
    - Predicting any token in the input sequence (which is the conventional role of language models).
    - Creating a sophisticated embedding, which could serve as the input for another system, such as a classifier.
- **Decoder-only** architectures generate new tokens from the text already generated. Decoder-only models typically excel at generating sequences; modern decoder-only models can use their generation power to create continuations of dialog histories and other prompts.


### Self-attention

#### Intro

To enhance context, Transformers rely heavily on a concept called [**self-attention**](https://developers.google.com/machine-learning/glossary#self-attention). Effectively, on behalf of each token of input, self-attention asks the following question:

Word embeddings cannot take context into account, which is important to truly master a language.

Take the word **"Bank"**. In a static embedding space, "Bank" only has _one_ coordinate. But consider these two sentences:

1. "I sat by the river **bank**."
2. "I deposited money in the **bank**."

Self-attention via transformers solves this problem by creating a mathematical method to give a word a **contextualized vector** representation that changes based on the context of the surrounding words in a sentence.

For example, self-attention should accomplish the following:

- In sentence 1, "bank" should pay attention to "river"
- In sentence 2, "bank" should pay attention to "money".

#### Matrix Formalism

We use three matrices in self-attention: **Queries (Q)**, **Keys (K)**, and **Values (V)**

Think of it like a database:

- **Query (Q):** What you type into the search bar (e.g., "calculus tutorial"). 
	- This is what a word is _looking for_.
- **Key (K):** The video title/tags (e.g., "Math 101: Derivatives"). 
	- This is what a word _offers_ to others.
- **Value (V):** The actual video content you watch. 
	- This is the underlying meaning the word provides if it's a good match.


In a Transformer, _every single word_ in a sentence generates its own Query, Key, and Value vectors by multiplying its original word embedding by three learned weight matrices ($W^Q, W^K, W^V$) which are learned via backpropagation.

The first step is to gather the three matrices you need: $Q$, $K$, and $V$, which are derived from multiplying each input word embedding by the associated weights:

$$ q^{<t>} = W_Q \cdot x^{<t>}$$

$$k^{<t>} = W_K \cdot x^{<t>} $$

$$ v^{<t>} = W_V \cdot x^{<t>}$$

- $x^{<t>}$: the **positionally-encoded** version of a word embedding. Has $d$ elements, which is the embedding size.
- $k^{<t>}$: the key vector for the word $x^{<t>}$.
- $q^{<t>}$: the query vector for the word $x^{<t>}$.
- $v^{<t>}$: the value vector for the word $x^{<t>}$.

> [!NOTE]
> Each weight matrix $W^Q, W^K, W^V$ is $d \times d$ dimensional, which will result in a linear transformation of the positionally-encoded embedding (it will retain the same size).

You can then form $Q$, $K$, and $V$ by just stacking each generated $k^{<t>}, q^{<t>}, v^{<t>}$ on top of each other in rows.

Here's the full  formula:

$$\text{Attention}(Q, K, V) = \text{softmax}\left(\frac{QK^T}{\sqrt{d_k}}\right)V$$

- **$QK^T$ (The Dot Product):** We take the dot product of every word's Query with every other word's Key. As we learned in Step 1, the dot product measures _similarity_. If the Query of "bank" aligns well with the Key of "river", the resulting dot product is a large positive number!
- **$\sqrt{d_k}$ (The Scaling Factor):** We divide by the square root of the dimension of the key vectors. This is a neat calculus/probability trick: if dimensions get too high, dot products explode in magnitude, which pushes the softmax function into regions with tiny gradients (vanishing gradients). Scaling fixes this.
- **$\text{softmax}(\dots)$:** We apply the softmax function to turn these raw similarity scores into a probability distribution (weights that sum up to 1)

### Multi-head attention

But language is incredibly complex. Consider the word "saw" in: _"I saw the man with the saw."_ A word might need to track several different types of relationships at the same time:

- Who is doing the action? (Subject-Verb)
- What is the object?
- What is the tense? (Past/Present)
    

If we only have one set of Q, K, V matrices (one "attention head"), the model has to average all these relationships together, muddying the math.

**The Solution:** We create multiple "Heads"! Instead of one $W^Q, W^K, W^V$, we initialize, say, 8 different sets of these matrices. We project our word embeddings into 8 smaller, distinct mathematical subspaces.

- Head 1 might learn to pay attention to grammar.
- Head 2 might learn to pay attention to rhyming words.
- Head 8 might track emotional tone.

We run the Scaled Dot-Product Attention equation on all 8 heads in parallel, concatenate their resulting matrices, and multiply them by a final output weight matrix to get our new, incredibly rich, contextualized word embeddings.

## LLMs

LLMs make much better predictions than N-gram language models or recurrent neural networks because:

- LLMs contain far more [**parameters**](https://developers.google.com/machine-learning/glossary#parameter) than recurrent models.
- LLMs gather far more context.