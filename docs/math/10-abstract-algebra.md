A **metric space** is simply a pair $(\mathcal{X}, d)$, where:

- $\mathcal{X}$ is a set (in machine learning, usually $\mathbb{R}^d$, meaning each data point is a list of $d$ numbers, like height, weight, age, etc.).
    
- $d$ is a function $d: \mathcal{X} \times \mathcal{X} \to [0, \infty)$ that takes any two points and outputs a single real number representing the "distance" between them.