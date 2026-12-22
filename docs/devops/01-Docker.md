
## Containers from scratch

### Bare metal and virtual machines

Historically, if you wanted to run a web server, you either set up your own or you rented a literal server somewhere. We often call this "bare metal" because, well, your code is literally executing on the processor with no abstraction. This is great if you're extremely performance sensitive and you have ample and competent staffing to take care of these servers.

In the past, companies used a **bare metal** approach to hosting servers online, where they owned all the infrastructure and machines, where one machine had one OS and ran several different server processes as cloud deployment options on the same machine.

Here were the downsides:

- Expensive
- Not scalable
- Sometimes your machines broke down
- **processes affect each other**: A completely separate server someone deployed to the same machine, which could affect your server and process that you deployed because it's all on the same OS, the same machine, the same file system. 
- **security issues**: sharing the same physical host machine with no hypervisor meant that processes could snoop in on each other and wreak havoc on other servers on that same physical host machine.

Now companies moved away from bare metal and now do **virtual machines**, where they run multiple OSs on one machine, called _virtualization_. This allows you to run multiple servers in parallel on a single computer.

While you don’t have to manage the infrastructure yourself, you still have to care about it, leading to these downsides to VMs:

- You have to manage and update all the software yourself
- Your have to install everything yourself.
- **burning resources**: A hypervisor separating a bunch of OSs running is more resource-intensive and has more overhead than a normal bare metal approach.

That's where containers come in - they completely abstract away the hardware, so you don't have to care about managing the guest OS, only the code.

### How containers work


Containers consist of three main components:

1. `chroot`: jailing processes to isolate filesystems and prevent jailed processes from accessing each other's files.
2. **namespaces**: prevent users from seeing, accessing, or interfering with each other's processes and viewing process IDs on the underlying host OS.
3. **control groups**: using `cgroup` command to manage resource sharing and prevent one jailed process from eating up all the RAM and starving other jailed processes.

Through using these three components, you can create multiple containers on one single VM,  creating multiple virtualized and isolated filesystems and processes that use the underlying host OS, but running on the same VM.

> [!NOTE]
> Containers running on VMs are also more secure than running on a VM itself.

> [!NOTE]
> You can think of containers as using virtualization without a hypervisor. Through incredibly clever Linux by the way processes and using namespaces to isolate processes, file systems, and resources, and preventing other jailed processes from infringing on the RAM and taking away resources from other jailed processes. 
> 
> This allows you to mock out a hypervisor and virtualization without having the overhead of hypervisors. 

Containers live on a **Container Host** and use its underlying operating system, and the **container engine** (something like Docker) uses `chroot`, namespaces, and `cgroup` to create containers on the OS.

> [!NOTE]
> Because a container does not bundle an entire OS with it as opposed to a VM, as a result it is much more lightweight than a VM because it uses the underlying container host OS as the OS, which is possible through `chroot`, namespaces, and `cgroup`.


![](https://i.imgur.com/BaufJcu.jpeg)

- **Virtual Machines** virtualize the entire hardware stack, including the operating system, so each VM runs a full OS. This makes VMs heavier, slower to start, and more resource-intensive.
- **Containers** virtualize at the operating system level, sharing the host OS kernel. They package just the application and its dependencies, making them lightweight, faster to start, and with less overhead

> [!NOTE]
> The main reason why containers are so widely use is because they accelerate the feedback loop and accelerates devops teams.

### Making a container from scratch
#### chroot

We can start making containers from scratch by running this docker command to enter the interactive shell on an ubuntu OS:

```bash
docker run -it --name docker-host --rm --privileged ubuntu:jammy
```

We can then see what version of the OS we are on by logging the `/etc/issue` file that all ubuntu machines have:

```bash
cat /etc/issue
```

You can create a a new folder and then run the `chroot` command to make that folder the root and then run a command within that new root.

```bash
chroot <new-folder> <command>
```

> [!NOTE]
> You can think of the `chroot` command as saying, "Okay this is the new folder that is root and from now on you can only see folders and files that are children of this folder." It's basically making it the new root folder. 

Here is how to create a container from scratch, starting with `chroot`:

1. Make a new folder

```
mkdir /new-root
```

2. For all additional commands and libraries you want to copy over into that new root, because it can't see anything outside of itself once `chroot` is executed, you need to run the `ldd <filepath>` command to find the dependency list of a package like bash:

```bash
ldd /bin/bash
```

3. Create a `lib` and `lib64` and `bin` directories to house libraries and commands:

```
mkdir /new-root/lib
mkdir /new-root/lib64
mkdir /new-root/bin
```

4. Copy over all dependencies outputted by `ldd /bin/bash` into the `/new-root/lib` or `/new-root/lib64` folders.


![](https://i.imgur.com/ZLSAlCi.jpeg)


5. Copy over the bash binary into the `bin` folder

```bash
cp $(which bash) /new-root/bin
```

6. Run the `chroot` command:


![](https://i.imgur.com/k0eOMN2.jpeg)


Now just repeat for every single command a Linux distro ships (`cat`, `tail`, etc.), and you're done! 

Now, this isn't secure. The only thing we've protected is the file system, mostly.

1. chroot in a terminal into our environment
2. In another terminal, run `docker exec -it docker-host bash`. This will get another terminal session #2 for us (I'll refer to the chroot'd environment as #1)
3. Run `tail -f /my-new-root/secret.txt &` in #2. This will start an infinitely running process in the background.
4. Run `ps` to see the process list in #2 and see the `tail` process running. Copy the PID (process ID) for the tail process.
5. In #1, the chroot'd shell, run `kill <PID you just copied>`. This will kill the tail process from inside the `chroot'd` environment. This is a problem because that means chroot isn't enough to isolate someone. We need more barriers. This is just one problem, processes, but it's illustrative that we need more isolation beyond just the file system.

Because different jailed filesystems can access each others' processes and kill them, to prevent that we use **namespaces**

#### Namespaces

Namespaces prevent users from seeing, accessing, or interfering with each other's processes. Each user gets their own isolated process namespace with separate process IDs, so they cannot see, kill, hijack, or otherwise manipulate processes belonging to other users on the same server.

So let's create a chroot'd environment now that's isolated using namespaces using a new command: `unshare`. 

`unshare` creates a new isolated namespace from its parent (so you, the server provider can't spy on Bob nor Alice either) and all other future tenants.

```bash
## Install debootstrap
apt-get update -y
apt-get install debootstrap -y
debootstrap --variant=minbase jammy /better-root

# head into the new namespace'd, chroot'd environment
unshare --mount --uts --ipc --net --pid --fork --user --map-root-user chroot /better-root bash # this also chroot's for us
mount -t proc none /proc # process namespace
mount -t sysfs none /sys # filesystem
mount -t tmpfs none /tmp # filesystem
```

The flags represent all the built-in linux namespaces we can add into our own custom namespace:


![](https://i.imgur.com/PwYpMTk.jpeg)

#### `cgroup`

Right now, even with jailed processes and namespaces, we have no way for something like a hypervisor would do for resource management, to prevent one jailed process from hogging all the RAM and starving other jailed processes.

Cgroups (control groups) are a Linux kernel feature for isolating and limiting computing resources like CPU and RAM for individual process trees, preventing one process from consuming all system resources.

The `cgroup` command is a command that lets you allocate a predefined amount of resources that a process should have, not allowing it to go beyond that point.


### Container runtimes

In the early days of containers (2014/2015), containers were started and managed by a container engine, which has these components:

- **container runner**: a core component that runs the containers
- **optional daemon**: optional daemon that controls the containers.
- **command line interface**

Docker and Podman are examples of a container engine.

Nowadays, we package our containers via the OCI (open containers initiative), which describe the standard format for packaging applications into containers.

Container runtimes split off from container engines as separate projects, where a CRI (container runtime interface) provides an abstract interface to implement a container engine.

- **ContainerD**: the common runtime for Docker containers.
- **CRI-O**: the common runtime for Podman
- **Runc**: the OCI-standardized container runtime that can run Containerd and Cri-O and all other container runtimes.

Here's how it all fits together.

![](https://i.imgur.com/gPcpEOr.jpeg)

#### `crictl` as the CRI CLI

Since all container runtimes implement the CRI, you can use the same CRI-compatible CLI to interface with any kind of container, be it docker, orb, or podman.

```bash
# like docker ps
crictl ps
```

#### Podman

Podman works out of the box with RHEL because Podman is the native Red Hat-supported container engine, runs daemonless, integrates better with SELinux, and avoids some of the Docker bridge/networking issues that are common on hardened RHEL systems.

Here are the core advantages of using podman over docker:

- **no daemon**: No background daemon means fewer services, permission errors, and troubleshooting points.
- **SELinux-friendly**: Red Hat designed Podman to work with SELinux out of the box, while Docker requires custom policy adjustments.
- **rootless containers**: Docker requires privileged root access to run containers, while Podman does not.
- **no bridge network**: Docker creates its own bridge network to facilitate inter-container communication on the `docker0` bridge network, while podman uses the built-in `netavark` bridge networks that ship with Linux.

here's how you install podman and podman docker.

```bash
sudo dnf update -y
sudo dnf install -y podman podman-docker
podman info
podman version

docker ps
```

`podman-docker` specifically is a library that provides a docker CLI that uses podman under the hood, so anything you can do with docker will just use podman instead.

## Docker desktop substitutes

### Colima

Colima is an open-source version of docker desktop for mac.

Here are the steps to install and use:

1. Install with brew

```bash
brew install colima
```

2. Install docker

```bash
brew install docker
```

3. Start

```bash
colima start
docker run hello-world
docker ps
```


#### Colima commands

- `colima start`: starts colima as a background service.

```bash
# Basic start
colima start

# Custom resources
colima start --cpus 4 --memory 8 --disk 100

# With Kubernetes
colima start --kubernetes

# Using containerd runtime
colima start --runtime containerd

# Using Incus runtime
colima start --runtime incus

# VZ framework on macOS 13+ with virtiofs mounts
colima start --vm-type vz --mount-type virtiofs

# Enable Rosetta for x86_64 emulation on Apple Silicon
colima start --vm-type vz --vz-rosetta

# Mount directories (read-only and writable)
colima start --mount ~/projects:w --mount ~/data

# Custom DNS servers
colima start --dns 8.8.8.8 --dns 8.8.4.4

# With SSH agent forwarding
colima start --ssh-agent

# Edit configuration before starting
colima start --edit

# Named profile with custom resources
colima start dev --cpus 4 --memory 8

# Enable network address (macOS)
colima start --network-address

# Disable volume mounts
colima start --mount=none

# Disable port forwarding
colima start --port-forwarder=none
```

- `colima stop`: stops the colima VM

```bash
colima stop [profile] [flags]


# Stop default profile
colima stop

# Stop specific profile
colima stop dev

```

- `colima restart`: restarts the colima VM

```bash
colima restart [profile] [flags]


# Restart default profile
colima restart

# Restart specific profile
colima restart dev
```

- `colima status`: shows the status of the Colima VM

```
colima status [profile] [flags]
```

- `colima list`: lists all the colima profiles

```bash
colima list --json
```

- `colima delete`: deletes the colima VM instance. By default, `colima delete` removes the VM but preserves container data (images, volumes). Use `--data` for a complete teardown. Data is only restored when the profile is restarted with the same runtime.

```bash
colima delete [profile] [flags]
```

| Flag      | Description                                               |
| --------- | --------------------------------------------------------- |
| `--data`  | Delete instance and all associated data (images, volumes) |
| `--force` | Force delete without confirmation                         |

#### Colima SSH commands

This is how you SSH into the colima vm:

```bash
colima ssh [profile] [flags] [-- command]
```

```bash
# Interactive SSH session
colima ssh

# Run a command
colima ssh -- ls -la

# Run command in specific profile
colima ssh dev -- docker ps
```

The `colima ssh-config` command shows SSH configuration for the Colima VM:

```bash
colima ssh-config [profile] [flags]
```


#### Colima kubernetes commands

Manage Kubernetes in a running Colima instance.


```bash
colima kubernetes start [profile]
```


```bash
colima kubernetes stop [profile]
```


```bash
colima kubernetes reset [profile]
```


```bash
# Start Kubernetes on default profile
colima kubernetes start

# Stop Kubernetes on specific profile
colima kubernetes stop dev

# Reset Kubernetes cluster
colima kubernetes reset
```

#### Colima running AI models

Kulima can run AI models within containers either using Docker or some other container runtime, and it can directly run any model hosted on Docker registry, Hugging Face. or Ollama.

1. Install krunkit for GPU access from the model running in a container

```bash
brew tap slp/krun && brew install krunkit
```

2. Start the VM with the Colima krunkit type

```bash
colima start --vm-type krunkit
```

3. Download and run inference on an AI model, where the default is that it pulls from the docker registry:

```bash
# Start an interactive chat session
colima model run gemma3

# Or run a one-off prompt
colima model run gemma3 "Explain quantum computing in simple terms"
```


Colima supports two model runner backends:

- **Docker Model Runner** (default) - Uses Docker’s native AI model runner. Supports Docker AI Registry and HuggingFace.
- **Ramalama** - Uses [Ramalama](https://ramalama.ai/) for model execution. Supports HuggingFace and Ollama registries.

To switch between runners:

```bash
# Use docker runner (default)
colima model run gemma3 --runner docker

# Use ramalama runner
colima model run gemma3 --runner ramalama
```

The runner can also be configured in the Colima config file:

```embed
title: "Configuration | Colima - Container runtimes on macOS and Linux"
image: "https://colima.run/images/colima-logo-horizontal.svg"
description: "Configure Colima for your needs"
url: "https://colima.run/docs/configuration/"
favicon: ""
aspectRatio: "50"
```


You can even configure a Colema VM profile specifically for running AI workloads:

```bash
# Create an AI-specific profile
colima start ai --vm-type krunkit --cpus 4 --memory 16 --disk 50

# Setup and run models on the AI profile
colima model setup -p ai
colima model run gemma3 -p ai

# Your main development profile remains unaffected
colima start  # default profile with Docker
```

This allows you to:

- Keep AI resources isolated from development containers
- Quickly switch between AI and development workloads
- Delete AI resources without affecting your development environment
##### Docker registry models

The [Docker AI Registry](https://hub.docker.com/u/ai) provides curated, optimized models for local inference. When no prefix is specified, Docker AI Registry is used by default.

```bash
# Run models from Docker AI Registry (default, no prefix needed)
colima model run gemma3
colima model run llama3.2
colima model run qwen2.5
colima model run phi4
colima model run mistral
```

Browse available models at [hub.docker.com/u/ai](https://hub.docker.com/u/ai).

##### Huggingface models

[HuggingFace](https://huggingface.co/) hosts thousands of open-source models. The prefix syntax differs by runner:

```bash
# Docker Model Runner uses hf.co/ prefix
colima model run hf.co/microsoft/Phi-3-mini-4k-instruct-gguf

# Ramalama uses hf:// prefix
colima model run hf://microsoft/Phi-3-mini-4k-instruct-gguf --runner ramalama
```

Browse models at [huggingface.co/models](https://huggingface.co/models).


##### Ollama models

_**NOTE:** **Ollama Registry** is only available with the **Ramalama** runner._

[Ollama](https://ollama.com/) provides a curated collection of popular open-source models optimized for local inference. Use the `ollama://` prefix.

```bash
# Run Ollama models with ollama:// prefix (requires ramalama runner)
colima model run ollama://gemma3 --runner ramalama
colima model run ollama://llama3.2 --runner ramalama
```

Browse available models at [ollama.com/library](https://ollama.com/library).


#### Serving models

[Open WebUI](https://openwebui.com/) is a feature-rich, self-hosted web interface for AI models. You can use it with Colima by serving a model and pointing OpenWebUI to the served endpoint.

First, serve a model:

```bash
colima model serve gemma3
```

Then run OpenWeb UI in Docker, specifying the Colima model server as the OpenAI API base URL:

```bash
docker run --rm -it -p 3000:8080 \
  -e OPENAI_API_BASE_URL=http://host.docker.internal:8080 \
  -v open-webui:/app/backend/data \
  --name open-webui \
  ghcr.io/open-webui/open-webui:main
```

OpenWebUI will be available at `http://localhost:3000`.

**With web search enabled:**

```bash
docker run --rm -it -p 3000:8080 \
  -e OPENAI_API_BASE_URL=http://host.docker.internal:8080 \
  -e ENABLE_WEB_SEARCH=true \
  -v open-webui:/app/backend/data \
  --name open-webui \
  ghcr.io/open-webui/open-webui:main
```

> **Note:** `host.docker.internal` allows the Docker container to access services running on the host machine (in this case, the Colima model server on port 8080).


## Docker Basics

### The absolute basics

One thing to keep in mind is this concept of _layer caching_. Docker will attempt to avoid repeating as many steps as possible, so if we install dependencies before adding the code to copy our application code, the install dependencies step will be cached.

- No matter how much we change our application code, since the install step ran beforehand, it will be unaffected in the cache.
- The only time we have to reinstall dependencies is when the contents of our `package.json` changes.

```dockerfile
# install node lts version on alpine linux distro, which is only 5mb in size
FROM node:lts-alpine
# create app folder in our docker container, which will contain all application code
# /app acts as root.
WORKDIR /app

# copy package.json for install caching. Only reinstall if the file changes.
COPY package.json ./
# install all dependencies but omit dev dependencies
RUN npm install --only=production

# copy every single folder and file from root directory into the workdir, app.
COPY . .

RUN npm run build --prefix client

# prevent hackers from hacking into our container and running commands as root
USER node

# run this command when the container starts, in exec form (safer)
CMD ["npm", "start", "--prefix", "server"]

# set environment variable
ENV PORT=8000

# expose port 8000 to the outside world
EXPOSE 8000
```

- `ENV` sets environment variables that will be available during the container process
- `RUN` runs shell commands.
- `EXPOSE` just serves as documentation for the port that the container process will be running on, but is overrided by port forwarding
- `CMD` is the main command you want to run. This is the actual command that starts the docker file. There can only be one of these per Dockerfile, and for good reason.

> [!NOTE]
> The `CMD` command will not be executed when an image is built, but rather when a container is built from the image and spins up.

#### **Dockerignore**

To avoid copying over or including files and folders you don’t want, docker has a similar concept to git called a `.dockerignore` file. You’ll often put `node_modules` and `.git` in there.

```docker
node_modules
.git
```

#### **Building docker images**

The `docker build` command looks for a dockerfile and builds a docker image from that.

- `docker build .` : builds a docker image by finding the dockerfile in the current directory and building a docker image from that
- `docker build . -t <IMAGE_NAME>:<TAG>` : builds a docker image from the dockerfile in the current directory and allows you to name the image and specify a tag for a version.

When deciding with OS docker image to build off on, think, “what can I do to capture this moment and make sure it doesn’t break in the future?”

Using the `--tag` option or the shorthand `-t` option, you can name and tag your docker builds like so:

```bash
docker build --tag <image-name>:<tag-number> .
```

- The `image-name` will be the name of your image, and the `tag-number` will be the specific docker tag versioning to fetch a specific container version.
- The tag number doesn’t really have to be a number, but it’s recommended. In fact, it’s “latest” by default.



### DockerFile

#### CMD vs ENTRYPOINT

There can only be one `ENTRYPOINT` or `CMD` command per Dockerfile.

- `ENTRYPOINT`: the default command to be executed on container startup.
	- If not specified, the default command is `/bin/sh -c` (opens the bash shell)
- `CMD`: the command to run on container startup
	- This is given highest priority.


![](https://i.imgur.com/isaXI4X.jpeg)

#### Variables

**environment variables**
****

You can specify environment variables with the `ENV` command and then provide a key value pair, like so:

![](https://i.imgur.com/XDF9Obb.png)

**args**

The `ARGS` command in docker allows you to define variables in your dockerfile and then use template string interpolation with `${...}` to access those variables.

![](https://i.imgur.com/GWwjPMO.png)




#### Making secure containers

When creating the docker file, remember that the default user is root.

If you run a docker container with `docker run` and then override the main command with `whoami`, you’ll the see that the root user is active.

In the below example, we take advtange of the `node` user already supplied on node images, as we use that user as the owner of all our app resources.

```dockerfile
FROM node:18-alpine

# security practice: run as non-root user, prevent root user access
# runs as the node user
USER node

# this becomes the new root folder for the rest of the commands
WORKDIR /home/node/app

COPY --chown=node:node index.js index.js

CMD ["node", "index.js"]
```

- `FROM <image>` : starts our container by building off another docker image from dockerhub. Here we use node 18 running on alpine linux
- `USER <user>` : switches to the specified user, often done to prevent root access
- `WORKDIR <path>` : creates the specified path and cd’s into it. The current working directory becomes that path in the container. It becomes the “root folder” for the rest of all the commands in the docker file.
- `CMD <command>` : defines the main command for a container. The command is written in exec mode.

You can also make custom users like so:

```dockerfile
FROM node:18-alpine

# 1. create new user called new_user
RUN useradd -ms /bin/bash new_user
# 2. security practice: run as non-root user, prevent root user access
USER new_user

# 3. this becomes the new root folder for the rest of the commands
WORKDIR /home/node/app

COPY --chown=node:node index.js index.js

CMD ["node", "index.js"]
```


We want the policy of least power for best security practices, so we’ll change the user:
1. The node image gives us another user called `node` with limited privileges. Switch to this user using the `USER node` command.
2. Supply cli-specific commands like `COPY` with `--chown=node:node` as the first argument to make the user the owner or executor of the action.

The `--chown` command is redundant here because all commands after you set the user with `USER` will be run by the current user. It's good for just being explicit.
    
```dockerfile
COPY --chown=node:node index.js index.js
```

#### Examples

**example 1: secure vite app**
****
This first example shows how to correctly use user and user groups for maximum security within a container process. You can pretty much just copy this from project to project:

```bash
FROM node:20-alpine

# 1. for security, run as non-root user
RUN addgroup app && adduser -S -G app app
USER app

# 2. set the working directory to /app
WORKDIR /app

# 3. copy package jsons for docker cache
COPY package*.json ./

# 3a. deal with weird ownership issues
USER root
RUN chown -R app:app .
USER app

# 4. install dependencies
RUN npm install

# 5. copy the rest of the files to the working directory
COPY . .

# 6. expose port 
EXPOSE 5173

# 7. run app
ENTRYPOINT npm run dev
```

**example 2: node server**
****
For the docker image to handle dependencies in a node app, this is how the dockerfile should be:

```dockerfile
FROM node:18-alpine
USER node

# we need to own this folder so we can run npm install in it
RUN mkdir /home/node/app
WORKDIR /home/node/app

# copy package and package lock json for layer caching
COPY --chown=node:node package*.json ./

# install all dependencies with npm ci
RUN npm ci

COPY --chown=node:node . .

ENV PORT=3000

CMD ["npm", "start"]
```

The most important part here is dependencies. Before copying over any files, we follow these steps:

1. Put `node_modules` in the `.dockerignore`
2. Copy over the package and package-lock JSON files.
3. Run the `npm ci` command for a clean install, which looks towards the more accurate `package-lock.json` to install libraries. It also automatically deletes `node_modules` before reinstalling.

Doing the install early on ensures container caching and faster rebuilding as long as we don’t modify the contents of the package JSON.
### Running containers

#### Basics

To run a specific docker image, we need to refer the image by its name, which you should have specified when you created the docker image

```bash
docker run -it -p <LOCAL_PORT>:<CONTAINER_PORT> <IMAGE_NAME>
```

The `docker run` command runs the container based on the instructions in the dockerfile.

- `-p`: specifies which port mapping behavior we define for running the docker image.
    - In the docker image, we expose a port for public use. Our application code running in the docker image will use that to create a server.
    - The `-p` syntax is like `-p <LOCAL_PORT>:<CONTAINER_PORT>` , so if we do a mapping of `3000:8000`, it shows that we want to map the container’s exposed 8000 port to our localhost:3000.
    - Keep in mind, it only makes sense to map publicly exposed ports in our container.
- `-it`:  puts you in an interactive container, meaning it gives you some visual feedback.
- `--name`: You can name containers while running them to ensure easy ways to reference them later on. You do this through the `--name` tag.

#### Supplying environment variables

You can supply pairs of environment variables when running a container with the `--env` flag. This is useful for dynamically supplying environment variables instead of statically establishing them in the Dockerfile.

The basic syntax for using the flag is `--env KEY=VALUE` or you can use the shorthand `-e`.

```bash
docker run --env PORT=3000 --env APP_NAME=docker <container>
```

#### Automatically deleting containers

You can automatically delete a container after you stop its process with the `--rm` flag. This is useful to avoid extra steps for cleanup afterwards.

```
docker run --rm <container> 
```


#### detached vs interactive mode

Containers by default run in **detached mode**, meaning that they run in daemon process in the background. If that's not what you want, then you can switch to **interactive mode**, which is a blocking process in the CLI and shows the container output.

Here are the two options for explicit specifying detached or interactive mode:

- `-d`: running a container with `docker run -d <image>` runs it in detached mode.
- `-it`: running a container with `docker run -it <image>` runs it in interactive mode.

You can also switch between detached and interactive mode with these CLI commands:

- `docker attach <container>`: reattaches to the process of a detached container
- `docker detach <container>`: detaches from the process of a running container

**interactive shell mode**
****
If you want to write some commands to do some testing from within the container's environment, then you have to go into *interactive shell mode*, which you can do like so:

![](https://i.imgur.com/dOvhWj5.png)

#### Running commands on a container

The basic syntax for running a docker container and overriding the `CMD` with your own command is as follows:

```bash
docker run <image> <cmd>
docker run -it <image> <cmd> # for interactive
docker run --rm <image> <cmd> # for cleanup after process exit
```

You specify the image to run, and then an optional command at the end called the `cmd`, which is the main command a docker image runs as soon as it spins up.

> [!NOTE]
> Every container has a main command specified by `CMD`, and passing in your own command as the last argument of `docker run <container>` will override that main command and run it.

- So `docker run alpine:3.10 ls` spins up alpine linux v3.10, and then runs the `ls` command in the root directory instead of just dropping you into a linux shell.

If you want to inspect a container and execute commands on it while its already running another process, thats when you use the `docker exec` command, to avoid overriding the `CMD`.

```
docker exec <container> <command>
```


### Copying files to containers

You can copy files and folders into and out from a running docker container using the `docker cp` command.

- The basic usage is `docker cp <src> <destination>` , where the src and destination are filepaths either located on your local machine or on the container.
- To refer to a remote container path, the syntax is `<container-name>:<path>` . For example, the path `boring_guy:/data` refers to the `/data` folder in the `boring_guy` container.

```bash
docker cp <src> <destination>
# copy everything in the data folder to the fluffy waffle container 
# at the /app/data path
docker cp data/. fluffy_waffle:/app/data
```

> [!TIP]
> Doing this is a poor man's version of a bind mount, so just use that instead.



### CLI reference

#### `docker build`

- `docker build --file=<filename>`: points to a specific dockerfile for building an image. Useful if you have different dockerfiles for prod and dev.
- `docker build --no-cache` : builds a docker image but without caching any layers or fetching from the cache.
- `docker build --target=<stage-name>` : builds a docker image from the specified stage in the dockerfile, which is useful for debugging or dev vs prod purposes.

#### Containers

**container lifecycle**

- `docker stop <container-id-or-name>` : stops the specified container
- `docker start <container-id-or-name>` : starts the specified stopped container
- `docker rm <container-id-or-name>` : deletes the specified container if its stopped
- `docker rm -f <the-container-id>` : stops and force deletes the specified container
- `docker container prune`: deletes all unused containers

**container info**

- `docker logs <container-id-or-name>` : views the logs of the specified container
- `docker container ls`: lists all containers
- `docker ps -a`: lists all containers
- `docker ps -q`: lists all curently running containers

#### Images

- `docker image ls` : lists all images
- `docker image prune` : deletes all dangling images
- `docker rm <image>`: deletes the image
- `docker image inspect <image:tag>`: inspects the specified image and its version

### The container registry
### Volumes and Bind mounts

You can think of both bind mounts and volumes as a way of maintaining state and persisting data throughout container builds and runs.

- **Bind mounts** are you exposing a folder from your file system to a container through a symbolic link, meaning changes to that folder will also be reflected in the container.
- **Volumes** are creating a folder on your container that also writes to local data on your filesystem, abstracted under Docker Desktop.

> [!NOTE]
> Bind mounts are more performant since they're a direct portal to your filesystem, but that also makes them less secure. Volumes are a higher abstraction and are more secure.

![](https://i.imgur.com/ReFlpJO.png)

Let's also learn some basic terminology:

- **ephemeral**: an adjective used for referring to data or systems that that maintain persistent state. An example is container by default - as soon as you delete them, they lose everything that ever happened in it.
- **snowflake server**: A snowflake server is when you have a server that uses ephemeral data sources or services, making losing all your data a real possibility.
	- If your server crashes and you were running an ephemeral, local data store like SQLite on it, then you lose all your data and the database resets back to the original state before the server crash.

#### Volumes vs bind mounts: final verdict

There is one key difference to understand between bind mounts and volumes: the key difference from bind mounts is that Docker is in control of the volume's location and lifecycle on the host.

- **bind mounts**: container gains complete unobscured access to the mounted folder from your local filesystem
- **volumes**: Docker controls where the volume's data lives on your local host filesystem, which is obscured from the user. Has more control over that data.

> [!IMPORTANT]
> They key here is this: bind mounts are file systems managed the host. They're just normal files in your host being mounted into a container. Volumes are different because they're a new file system that Docker manages that are mounted into your container. These Docker-managed file systems are not visible to the host system (they can be found but it's designed not to be.)

(Yes, I know I said "key" a lot).

You specify a bind mount or volume you want to attach to your container with the `--mount` option, and they have two different syntaxes:

- **Named volume**: `type=volume,src=my-volume,target=/usr/local/data`
- **Bind mount**: `type=bind,src=/path/to/data,target=/usr/local/data`

**When to Choose Volumes**
****
 If it would be annoying to have container processes reflect changes on your local filesystem, it's better to use volumes.

- For databases and other stateful applications.
- When data portability and ease of backup/migration are important.
- When you want Docker to manage the data's lifecycle and location.
- When security is a significant concern, as volumes offer better isolation.

**When to Choose Bind Mounts**
****
Basically only use case is for copying over dotfiles and developing in a container.

- During local development for iterating on code or configurations quickly.
- When you need to provide existing configuration files from the host.
- When performance in a development context outweighs the benefits of volume management.

#### Bind Mounts

They are like portals to your host computer, providing a container direct access to your filesystem. Whatever code you change in a mounted folder will be immediately reflected in the container without having to rebuild.

Here is the basic syntax for specifying a bind mount:

```bash
docker run --mount type=bind,source=$LOCAL_DIR_SOURCE,target=$TARGET_CONTAINER_DIR
```

You specify a mount with the `--mount` option, and then when passing in the mount options, you specify a bind mount with the `type=bind` option. In fact, there are three key value pairs you have to care about:

- **`source`:** Path on the host machine to create a bind mount from
- **`target`:** Path inside the container where the host source path should be mounted
- **`type`:** Set to `bind` for bind mounts.
- **`consistency`:** Optional. `cached` can improve performance.

Here is a complete example:

```bash
docker run --mount \\ type=bind,source=/path/to/your/host/directory,target=/path/in/container your_image_name

docker run --mount type=bind,source="$(pwd)"/build,target=/usr/share/nginx/html 
-p 8080:80 nginx
```

A shorthand syntax for creating a bind mount is to use the `-v` option, which is less explicit. The syntax is like so, where you specify the local filepath to the container filepath mapping:

```bash
docker run -v <local-filepath>:<container-filepath> <your_image_name>
```

**bind mount security**
****
Because of the security risk with bind mounts, it is crucial that you give the container access to folders mindfully and with unprivileged permissions. For example, you can make bind mounts readonly in the mount option, preventing the container from changing your mounted content remotely:

- This is how you do it with the `--mount` option:
    
    ```bash
    docker run --mount \\
    type=bind,source=/localpath,target=/containerpath,readonly your_image_name
    ```
    
- This is how you do it with the `-v` option:
    
    ```bash
    docker run -v \\
    /path/to/your/host/directory:/path/in/container:ro your_image_name
    ```

#### Volumes

Volumes are a way of saving a container file on your local filesystem thereby having the changes persist across container runs. The actual local path of where the container data lives is abstracted away, as opposed to bind mounts.

Here are the key characteristics of volumes in docker:

- **Docker-Managed**: Docker handles the creation, location, and lifecycle of volumes.
- **Persistent Data:** Data stored in volumes persists even after the container that created or used it is stopped or removed.
- **Portability**: Volumes are more portable than bind mounts. Because Docker manages the volume's location, you can move a volume between hosts more easily (though this requires specific tools or methods).
- **Abstraction**: Volumes provide an abstraction layer over the host's filesystem, making them less dependent on the host's specific directory structure.
- **Data Isolation**: Data in volumes is typically stored in an area managed by Docker, making it more isolated from the host's general filesystem.
- **Backup and Migration**: Docker provides commands and APIs for backing up and migrating volumes.

Two major use cases for using docker volumes are for a persistent database and for sharing volumes between containers. Even when the container is deleted, the volume isn't - persistence achieved.

There are two ways to use volumes:

**method 1) unnamed volume mount**

---

The below command using `-v` and only supplying the path to the directory you want to volume mount will automatically create an anonymous volume in Docker.

```bash
docker run -v /app/data your_image_name
```

> [!WARNING]
> However, be warned - the volume name will be some random obfuscated id.

**method 2) named volume mount**

---

1. Create a volume with the `docker volume create <volume-name>` command
    
2. Run the container with the volume attached using the command. Use the `--mount` flag, and then specify these three keys: **type, src, target.**
    
    - `type=volume` : specifies that we are mounting a volume
    - `src=<volume-name>` : the volume to mount
    - `target=<path>` : where in the container filesystem to mount the volume
    
    ```bash
    docker run -dp 127.0.0.1:3000:3000 --mount 
    type=volume,src=todo-db,target=/etc/todos getting-started
    ```
    

You can also use the `-v` flag, which is the shorthand for mounting, and in this case, volume mounting:

```bash
docker run -v <volume-name>:<container_path> <image_name>
```

**docker volume reference**

Here is a reference for the volumes commands:

- `docker volume ls`: lists all volumes
- `docker volume create <volume_name>` : creates a volume with the specified name
- `docker volume inspect <volume_name>` : gets detailed info about the specified volume.
- `docker volume rm <volume_name>` : deletes the specified volume.
- `docker volume rm <volume_name>` : deletes the specified volume.

**volume examples**
****

The below example runs a postgres container and automatically creates a volume called `postgres_data`.

```bash
docker run -d --name my-postgres \
  -e POSTGRES_PASSWORD=mysecretpassword \
  --mount type=volume,source=postgres_data,target=/var/lib/postgresql/data \
  postgres:latest
```


### Networks

Networks are a useful way of connecting containers to each other via a shared network without needlessly exposing ports running SQL or mongo to the real world.

> [!NOTE]
> The main benefit is that they enable containers to talk to each other without exposing their ports directly to the host or the outside world.


Here are 4 benefits of working with docker networks in multi-container applications:

- **Container Communication**: Enable containers to talk to each other without exposing their ports directly to the host or the outside world.
- I**solation**: Network isolation prevents containers from accessing networks or resources they shouldn't have access to.
- **Service Discovery**: Allows containers to find and connect to other containers by their name or alias within the same network.
- **Portability**: Networking configurations are defined as part of the container or service definition, making them more portable.

#### Docker networking theory
##### How networking works on your laptop

Your laptop typically has one NIC that connects to your network into the switch and has a single IP address (e.g., `172.21.17.78`) that the layer 3 router recognizes.

To understand how a single laptop can host dozens of isolated containers—each with its own IP address—we have to look at how operating systems virtualize network hardware.

Your laptop relies on a physical or wireless **NIC (Network Interface Card)**, such as an Ethernet port or a Wi-Fi chip.

```
[ Router / Gateway ] <--> [ Network Switch ] <--> [ Physical NIC ] <--> [ Linux Kernel (Root Namespace) ]
```

- **The Single Pipeline:** Your physical NIC acts as a single hardware pipeline. It is assigned a single MAC address (Layer 2) and receives an IP address (Layer 3) from your local router's DHCP server (e.g., `172.21.17.78`).
- **The Operating System's Role:** When data packets arrive at this NIC, the operating system's kernel intercept them. In a standard setup, the kernel assumes all packets are meant for applications running directly on the host operating system.

**namespaces**

In Linux, the concept of **Namespaces** is what makes containerization possible. 

By default, your laptop runs in a single, default namespace (often called the **Root Namespace**). Every application you open shares the exact same routing table, firewall rules, and network interfaces.

Containers have their own namespaces. Each container can have its own network namespace, which means it can have its own IP address within a virtual network.


![](https://i.imgur.com/SJiWxV6.jpeg)


Docker isolates containers by instructing the OS kernel to carve out independent **Network Namespaces** (using `unshare` with the `--net` flag)

- **Complete Isolation:** When a container is born inside its own network namespace, it cannot see the host's network configuration.
- **Blank Slate:** Inside its namespace, the container has its own private loopback interface (`127.0.0.1`), its own independent routing table, and its own firewall (`iptables`) rules.

Here are the rules:

1. Each container gets its own network namespace.
2. Because of the network namespace, each container has its own IP address.
3. Ports need to be unique in the network namespace

Since each container has its own IP address, referencing localhost within a container literally just references the loopback address on that IP address, not your host `localhost`.

To achieve this container-to-host mapping, we must manually map a host port to the container port.

**virtual NICs**

The `ifconfig` (Ubuntu) or `ipconfig` (Windows) shows all the virtual networks (NICs) on your host machine:

```
amallick@5DTBSJ4:~$ ifconfig
br-f6279d69b3dd: flags=4099<UP,BROADCAST,MULTICAST>  mtu 1500
        inet 192.168.49.1  netmask 255.255.255.0  broadcast 192.168.49.255
        ether da:a2:86:76:16:c8  txqueuelen 0  (Ethernet)
        RX packets 0  bytes 0 (0.0 B)
        RX errors 0  dropped 0  overruns 0  frame 0
        TX packets 0  bytes 0 (0.0 B)
        TX errors 0  dropped 0 overruns 0  carrier 0  collisions 0

docker0: flags=4099<UP,BROADCAST,MULTICAST>  mtu 1500
        inet 172.17.0.1  netmask 255.255.0.0  broadcast 172.17.255.255
        ether 5a:2b:7a:62:18:65  txqueuelen 0  (Ethernet)
        RX packets 0  bytes 0 (0.0 B)
        RX errors 0  dropped 0  overruns 0  frame 0
        TX packets 0  bytes 0 (0.0 B)
        TX errors 0  dropped 2 overruns 0  carrier 0  collisions 0

eth0: flags=4163<UP,BROADCAST,RUNNING,MULTICAST>  mtu 1390
        inet 172.21.17.78  netmask 255.255.240.0  broadcast 172.21.31.255
        inet6 fe80::215:5dff:fe4f:8c8e  prefixlen 64  scopeid 0x20<link>
        ether 00:15:5d:4f:8c:8e  txqueuelen 1000  (Ethernet)
        RX packets 266  bytes 196256 (196.2 KB)
        RX errors 0  dropped 0  overruns 0  frame 0
        TX packets 361  bytes 30599 (30.5 KB)
        TX errors 0  dropped 0 overruns 0  carrier 0  collisions 0

lo: flags=73<UP,LOOPBACK,RUNNING>  mtu 65536
        inet 127.0.0.1  netmask 255.0.0.0
        inet6 ::1  prefixlen 128  scopeid 0x10<host>
        loop  txqueuelen 1000  (Local Loopback)
        RX packets 104  bytes 9404 (9.4 KB)
        RX errors 0  dropped 0  overruns 0  frame 0
        TX packets 104  bytes 9404 (9.4 KB)
        TX errors 0  dropped 0 overruns 0  carrier 0  collisions 0
```

Here's the breakdown:

1. **br-f6279d69b3d3 (Bridge Network)**:
    
    - **inet 192.168.49.1**: This is the IP address assigned to the Docker bridge network, allowing containers to communicate.
    - **netmask 255.255.255.0**: This specifies the range of IPs within this network.
2. **docker0 (Docker Network Interface)**:
    
    - **inet 172.17.0.1**: The default gateway for containers running on the bridge network. Containers can access this IP to communicate with each other or the host.
3. **eth0 (External Interface)**:
    
    - **inet 172.21.17.78**: This is the IP address of the host machine's network interface, allowing external communication.
    - **netmask 255.255.240.0**: Defines the subnet range for this interface.
4. **lo (Loopback Interface)**:
    
    - **inet 127.0.0.1**: A virtual interface used for internal communication within the host.
##### How networking works in Docker

**Docker bridge**

If network namespaces are completely isolated, how do they talk to each other or reach the internet? Docker builds a software-defined local area network using a **Virtual Bridge** (usually named `docker0`) that creates an **overlay network**.

- **overlay network**: a virtual network that allows containers running on different hosts to communicate.
- **CNI**: the CNI provides a standard for defining the overlay network

The overlay network through the CNI manages the IP addresses for different containers.

A virtual bridge acts exactly like a physical hardware switch, but it exists purely in your computer's RAM and CPU cycles.

```
+----------------------------------------------------+

| Linux Kernel                                       |
|                                                    |
|  [ Container 1 ]                [ Container 2 ]    |
|  (172.17.0.2/16)                (172.17.0.3/16)    |
|        |                                |          |
|     [eth0]                           [eth0]        |
|        |                                |          |
|     (vethA)                          (vethB)       |
|        \                                /          |
|      +------------------------------------+        |
|      |     Virtual Bridge (docker0)       |        |
|      |          (172.17.0.1/16)           |        |
|      +------------------------------------+        |
|                        |                           |
|             [ NAT / IP Forwarding ]                |
|                        |                           |
|                 [ Physical NIC ]                   |
|                 (172.21.17.78)                     |
+----------------------------------------------------+
```

To hook up an isolated container namespace to the virtual bridge, Docker creates a **Virtual Ethernet Pair (veth)**. Think of a `veth` pair as a virtual network cable with two ends:

1. Docker plugs **End A** (`eth0`) into the container's isolated network namespace.
2. Docker plugs **End B** (`vethXXXX`) into the host's `docker0` bridge network

The `docker0` bridge acts as the default gateway for these containers, usually claiming an internal private IP like `172.17.0.1`. When containers spin up, the bridge handles DHCP, assigning sequential IPs within that hidden subnet (e.g., `172.17.0.2`, `172.17.0.3`).


**Docker NAT**

Your home or corporate router only recognizes your laptop's real IP address (`172.21.17.78`). It has absolutely no idea that the `172.17.0.0/16` subnet exists inside your computer RAM.

If Container 1 tries to send a packet to an internet server, the kernel must translate the request using **NAT (Network Address Translation)**:

1. **Outbound Traffic (Masquerading):** When a packet leaves Container 1 (`172.17.0.2`) bound for Google, it hits the `docker0` bridge. The host kernel catches the packet right before it exits the physical NIC and rewrites the source IP to matching your laptop's real IP (`172.21.17.78`). When Google responds, the host kernel remembers the transaction and routes the reply back across the bridge to the container.
2. **Inbound Traffic (Port Forwarding):** When you publish a port using Docker (like `-p 8080:80`), Docker adds a rule to your host's firewall routing engine. It tells the host kernel: _"If any traffic hits our physical NIC on port 8080, intercept it, rewrite the destination address, and shove it down the virtual wire straight to Container 1 on port 80."_


**different network drivers**


Docker changes how applications communicate by virtualizing network environments. When you run containers, Docker isolates them using unique drivers depending on how you want them to talk to each other, the host engine, or the internet.

```
       [ Host Machine / Local Network ]
                      |
           [ Docker Bridge (docker0) ]
            /                       \
  [ Container A ]             [ Container B ]
```

There are 4 types of network drivers that Docker provides that allow you to change the behavior of docker networking, depending on which type of driver you currently use:

- **Bridge (Default):** Docker establishes a virtual private network inside your host machine. Every container launched gets its own private IP address within this subnet. They can easily talk to one another using container names as domain names, but they are isolated from the outside world unless you explicitly map a port (e.g., `-p 8080:80`).
- **Host:** This removes the network isolation between the container and the host engine. If your container runs an application on port 80, it directly claims port 80 on your physical host machine's IP address. It offers high performance but lacks isolation.
- **None:** Disables all networking. The container receives no external network interfaces except a loopback device, completely locking it down from inbound and outbound traffic.
- **Overlay:** Spans networks across multiple distinct physical Docker daemon hosts. This allows containers managed by Docker Swarm or Kubernetes clusters to communicate securely across servers without complex host-level routing.
- **Macvlan**: Allows you to assign a MAC address to a container, making it appear as a physical device on the network.

#### Viewing network info

- `docker network ls`: list all networks (bridges) docker has
- `docker network inspect <network-name>`: inspect the IP address and networking info of a specific docker network
#### **creating networks**

---

You can create networks with the `docker network create` command, also specifying the driver:

```bash
# create the network
docker network create --driver=bridge <network-name>
```

The `--driver` flag is used to specify what server you want managing the network. If you want the network to be available on your local machine but not accessible by host ports, then Docker Desktop provides the `bridge` default.

In fact, there are 4 special drivers you can specify:

- `bridge`: the default driver managed by Docker Desktop
- `host` : runs the network on the local machine, but not hiding the ports from the host machine. Has full access to the host network, with no network isolation
- `none`: no connection to the network, no external network connectivity.

#### **running stuff on networks**

You can then start running something on the network with `docker run`, but by specifying in which network you want to run the container with the `--network` flag:

```bash
# start the mongodb server, expose port 27017 from container to local machine
docker run -d --network=app-net -p 5432:27017 --name=db --rm mongo:7
```

Let’s dissect the above command:

- `--network=app-net` : runs the container in the network
- `-p 5432:27017` : port forwards the container’s 27017 port to the host machine port on 5432.

Since you can run multiple containers on the same network, all those containers have exposable ports they can each interact with. Here are the steps to understand working with networks in docker:

1. You list each port a container runs on with the `EXPOSE <PORT_NUMBER>` command in a dockerfile.
2. When you run multiple different containers in the same network, they can all access each other through the exposed container ports, which are not accessible by host machine
3. You can make individual containers accessible to the host by using port forwarding with `-p <HOST_PORT>:<CONTAINER_PORT>`.

```bash
# 1. Create the network
docker network create my_custom_bridge

# 1. run the database in the network
docker run -d --name db_container --network my_custom_bridge postgres:latest

# 2. run the app in the network so it can access db
	#. also port forward it so host machine can access.
docker run -d --name app_container --network my_custom_bridge -p 8080:3000 \\
	my_app_image
	
```

Here's an english high-level equivalent of what we did in the above example:
1. In the above example, we'll first create a network. 
2. Then we'll create a postgres container in that network that runs on port 5432 in the network. 
3. Then we'll create a container for our nodejs server that runs in the network, and have it run on port 3000. In our application code, it can access the postgres database through port 5432 because both containers run in the same network.
4. Then we can do port forwarding to expose our app's container port 3000 to the host machine port of 8080 to see our app on `http://localhost:8080`

#### **network reference**

---

- `docker network ls`: List all Docker networks
- `docker network inspect <network-name>`: Get detailed information about a specific network, including connected containers, subnet information, and gateway
- `docker network create --driver <network-name>` : Create a new custom network
- `docker network rm <network-name>`: Remove a custom network (only if no containers are connected)
- `docker network connect <network-name>` : Connect an existing container to a network
- `docker network disconnect <network-name>` : Disconnect a container from a network




### Advanced container configuration

#### Alpine linux

Alpine linux is a very small, barebones distribution of linux sitting around 5mb, which makes it not only ideal for production but also secure since it follows the least-power privelege

`apk` is the package manager we use for alpine linux, and we use `apk add <package>` to add a package. 

**Reducing size**

Alpine linux with node makes the final container size around 80mb, which will still small, we can reduce to around 55mb following these steps:

1. Build from alpine OS base image
    - The `apk add --update <package>` command first updates the apk package manager, and then installs packages.
    
    ```dockerfile
    FROM alpine:3.10
    
    RUN apk add --update nodejs npm
    ```
    
2. Add a user called node
    
    ```dockerfile
    RUN addgroup -S node && adduser -S node -G node
    
    USER node
    ```
    

The final code looks like this: 

```dockerfile
FROM alpine:3.10

RUN apk add --update nodejs npm

RUN addgroup -S node && adduser -S node -G node

USER node

RUN mkdir /home/node/code

WORKDIR /home/node/code

COPY --chown=node:node package-lock.json package.json ./

RUN npm ci

COPY --chown=node:node . .

CMD ["node", "index.js"]
```

> [!TIP]
> Alpine is the **production image** - as coined by the industry - because it's so small, but in development, use a larger image that has all the linux utilities, like debian.

Here is another example of a fullstack node alpine app:

```dockerfile
# syntax=docker/dockerfile:1

# Comments are provided throughout this file to help you get started.
# If you need more help, visit the Dockerfile reference guide at
# https://docs.docker.com/go/dockerfile-reference/

# Want to help us make this template better? Share your feedback here: https://forms.gle/ybq9Krt8jtBL3iCk7

ARG NODE_VERSION=24.0.2

FROM node:${NODE_VERSION}-alpine

# Use development for build to install devDependencies
ENV NODE_ENV=development
ENV USING_DOCKER=true
ENV USING_SERVER=true

# install bash
RUN apk add --no-cache bash

# Set working directory for all build stages.
RUN mkdir -p /usr/src/app
RUN chown -R node:node /usr/src/app
WORKDIR /usr/src/app

# Copy and install server dependencies
COPY package.json package-lock.json ./
RUN npm ci

# Copy and install frontend dependencies (including devDependencies for build)
COPY frontend/package.json frontend/package-lock.json ./frontend/
RUN cd frontend && npm install

# Copy the rest of the source code (excluding node_modules via .dockerignore)
COPY . .

# Build the frontend
RUN cd frontend && npm run build

# Change to production environment for runtime
ENV NODE_ENV=production

# Expose the port that the application listens on.
EXPOSE 5000

# Switch to node user for runtime
USER node

# Run the application.
CMD ["npm", "start"]
```

> [!DANGER]
> A really really important thing to note here is that when working with vite, it skips installing dev dependencies if you set `NODE_ENV=production`, so be careful. That is what leads to bugs.

#### Multistage builds

We can use a concept called _multistage builds_, where each **stage** uses a different base image. 

Each stage makes its own container, and then throws away the container at the end of the stage. Only the base image that is not a stage is what is actually built, but what makes this so useful is that we can use the `COPY --from=<stage-name>` option to hook into any stage's filesystem and copy over its files. 

The basic syntax is like so:

- `FROM <base_image> as <stage_name>`: creates a stage, pulling from the base image and naming it. The `as` keyword is what makes a container a stage instead of a normal container.
- `COPY --from=<stage_name>` hooks into the specified stage's filesystem and allows you to copy files from there into the current stage or final container.

```dockerfile
FROM <base_image> as <stage_name>
mkdir /build
WORKDIR /build
# ... install dependencies, copy project files

FROM <production_base_image>
WORKDIR /production_code

# copy dependency files and source code into final container
COPY --from=<stage_name> /build .
```

> [!NOTE]
> The main use case for multi-stage builds would be to use a large image with lots of pre-installed tools as a stage, install dependencies, and then throw that away. Then you would use a small production container as your non-stage final container to just copy over all dependencies from the builder stage without having to install dependency management tools like `npm`, resulting in a smaller final image.

For example, we could use a larger `node:20` image as the build stage to install our dependencies, throw that away, and then use a smaller `alpine` image to copy over the `node_modules` and source code from the builder stage without having to install `npm` and then run `npm install` in the alpine container. We essentially get to cut out `npm` for free, resulting in a ~10mb decrease in image size.



```dockerfile
# build stage: install dependencies
FROM node:12-stretch as builder
WORKDIR /build
COPY package-lock.json package.json ./
RUN npm ci
COPY . .

# runtime stage. Everything above is thrown away, but the files still remain
FROM alpine:3.10

# 1. add node
RUN apk add --update nodejs
RUN addgroup -S node && adduser -S node -G node
USER node

# 2. create work directory
RUN mkdir /home/node/code
WORKDIR /home/node/code

# 3. copy files from builder stage into current directory
COPY --from=builder --chown=node:node /build .
CMD ["node", "index.js"]
```

Here is an example in depth, where we install npm dependencies and copy files over in a primary build stage, and then move on to using alpine in a runtime stage to just run the files with node.

1. **build stage**: We create a build stage pulling from the massive `node:20` image, call it "node-builder".
2. **build stage**: We then create a folder, cd into it, install dependencies, and then copy over all project files
3. **runtime stage**: we use the tiny alpine linux image, install nodejs and omit npm to make the container size smaller.
4. **runtime stage**: we create a new user for security reasons, create a working directory and cd into it.
5. **runtime stage**: copy over all files from the `/build` folder from the build stage. We can now run our code.

This approach where we install all dependencies and copy our source code into the container in the build stage is useful, because then we can just "delete" npm afterwards in the next container stage by never installing it in the runtime stage.

```dockerfile
# build stage
FROM node:20 AS node-builder
RUN mkdir /build
WORKDIR /build
COPY package-lock.json package.json ./
RUN npm ci
COPY . .

# runtime stage
FROM alpine:3.19
RUN apk add --update nodejs
RUN addgroup -S node && adduser -S node -G node
USER node
RUN mkdir /home/node/code
WORKDIR /home/node/code
# copy over all files from /build folder from node-builder container
COPY --from=node-builder --chown=node:node /build .
CMD ["node", "index.js"]
```

**final example**
****
This is the final example, where I show how to correctly use `USER` and `chown` to build secure, least-privilege containers:

But first, we need to talk about when to run as a root and when to run as a user:

- **root**: stay as the root user when you need to install things and create directories
- **user**: change to a user when copying files to a folder you own, and when running commands from within a folder that the user owns. 

The key thing that we do in the below code is first make the `/build` folder (which needs root permissions), and *then* change ownership of the folder to the `node` user and group with the `chown <user>:<group> <dirname>` command, which then lets us copy files to that folder and run commands as we please.

After setting the current user going forward with `USER` and then cd'ing into a folder that the current user owns, you can now modify that folder (running commands, copying files) anyway you please without having to specify the `--chown` option.

```dockerfile
FROM alpine:3.21 AS builder

# Install Node.js and npm
RUN apk add --update nodejs npm

# Create non-root user and group
RUN addgroup -S node && adduser -S node -G node

# Create directory and set ownership (do this as root)
RUN mkdir /build && chown node:node /build

# Switch to non-root user after setup is complete
USER node
WORKDIR /build

# Copy package files with correct ownership
COPY package*.json ./

# Install dependencies as non-root user
RUN npm install

# Copy remaining files with correct ownership
COPY . ./

# Build the application
RUN npm run build

# Use nginx for serving static files
FROM nginx:alpine

# Copy only the built files to nginx
COPY --from=builder /build/dist /usr/share/nginx/html
```

#### Distroless containers

`debian-slim` might be a better option than `alpine` because `alpine` has a strange bug where it replaces the `glibc` linux library with `musl`, which may cause bugs in your code, especially in kubernetes. 

All distroless containers are based off `debian-slim` and you can use them like so:

```dockerfile
# build stage
FROM node:20 AS node-builder
WORKDIR /build
COPY package-lock.json package.json ./
RUN npm ci
COPY . .

# runtime stage
FROM gcr.io/distroless/nodejs20
COPY --from=node-builder --chown=node:node /build /app
WORKDIR /app
CMD ["index.js"]
```

## Security on Docker

### Best practices


![](https://i.imgur.com/DHMS9VA.jpeg)



![](https://i.imgur.com/UENQkqM.jpeg)

## Dev containers

Dev containers allow you to launch your VSCode workspace using a dockerfile or other images so you don't have to install things locally on your end. They allow for seamless development in collaboration. 

Under the hood, VS code uses bind mounts to take your current project, copy it into the container, and run a clean install with dependencies, but the dev container workflow with VS code is much better.

Here are some use cases:

- Ensuring everyone has the same VSCode extensions installed in the workspace
- Ensuring everyone has the same VSCode settings enabled in the workspace
- Ensuring everyone has the same binaries and images installed, like being able to use Deno, Bun, or FFMpeg.

### Creating dev containers

All dev container configuration will live inside a `.devcontainer` folder, specifically pointing to a `.devcontainer/devcontainer.json`. Here is a basic example of the `devcontainer.json`:


```json
{
  "name": "first dev container",
  "dockerFile": "Dockerfile",
  "remoteEnv": { "NODE_ENV": "development" },
  "build": {
    "options": ["--platform=linux/amd64"]
  },
  "features": {
    "ghcr.io/devcontainers/features/common-utils:2": {
      "installZsh": "true",
      "username": "node",
      "upgradePackages": "true"
    }
  },
  "customizations": {
    "vscode": {
      "extensions": [
        "dbaeumer.vscode-eslint",
        "sdras.fortnite-vscode-theme",
        "esbenp.prettier-vscode"
      ],
      "settings": {
        "workbench.colorTheme": "Fortnite",
        "terminal.integrated.shell.linux": "/bin/bash"
      }
    }
  },
  "postCreateCommand": "npm install"
}
```

Here are the important keys:

- `name` : the dev container’s name
- `dockerFile` : the path to the docker file that accompanies this. 
	- Only use this key if you're not using a base image for the devcontainer with the `image` key.
- `image`: the base image name to pull from docker hub. 
	- Only use this key if you're not using a custom Dockerfile with the `dockerFile` key.
- `appPort` : the ports on the docker container to expose
- `forwardPorts`: a list of exposed ports from the container to map to the host machine ports.
- `postCreateCommand` : the command to run after the dockerfile in the devcontainer finishes building.
	- think doing something like installing dependencies with `npm install` here
- `postStartCommand` : the command to run after the complete dock
	- think doing something like starting a process with `npm run dev` here
- `customization.vscode`: any customization settings to apply for the new environment
	- `settings` : any vscode settings to apply once inside the devcontainer environment
	- `extensions` : any vscode extensions to install once inside the devcontainer environment
- `features`: a list of additional tools to install (useful if not using custom dockerfile to install those things)
- `build.options`: a list of command-line options to pass when building the container, such as `--platform` to specify which paltform the container should be made for.

Now let's dive deep into the heart of building a dev container: choosing the image to base it off of. There are three ways to do so, but you can only choose one per dev container.

- **prebuilt image**: Use an image with the `image` key like `node:24` or a special microsoft image specifically for dev containers.
- **custom dockerfile**: point to the custom image you want to use through the `"dockerFile"` key.
- **docker compose**: point to the compose yaml file you want with through the `"dockerComposeFile"` key, but you must also specify the name of the service to spin up through the `"service"` key.

### Rebuilding dev containers

Whenever you make a change to your `devcontainer.json` or to the `Dockerfile` it points to, you should rebuild and reopen the devcontainer through the command palette.

### Variables in Dev containers

Globally available variables supplied by VSCode as well as environment variables from your host machine can be referenced and interpolated with `${VARIABLE_NAME}` syntax. 

#### Environment Variables

In your devcontainer, you can reference environment variables using the same template string interpolation syntax, but you have to specify which environment variables you want to read from: your local env vars or the ones from your base image/dockerfile:

- `${localEnv:VARIABLE_NAME}`: reads the value of `VARIABLE_NAME` from your local environment variables
- `${containerEnv:VARIABLE_NAME}`: reads the value of `VARIABLE_NAME` from the environment variables set in the base image or dockerfileor docker compose file

#### Built-in variables

Here are some built in variables you can reference:
- `${localWorkspaceFolder}`: the local absolute filepath on your host machine that represents the current workspace.
- `${containerWorkspaceFolder}`: the remote absolute filepath on the container that corresponds to the workspace in the container (mounted from your local one).

### Adding Bind mounts

You can use bind mounts to add in stuff like dotfiles, aliases, or other important files from your local laptop into the container. It essentially creates a link, where modifying the same file in either the devcontainer or on your local machine actually changes the file in both environments, so it's not just a simple copy - it's a view to a folder. 

```json title=".devcontainers/devcontainer.json"
{
  "mounts": ["source=${localWorkspaceFolder}/data,target=/container/data,type=bind,consistency=cached"]
}
```

In the `"mounts"` key, you provide a list of bind mounts you would like to mount in the devcontainer environment, and each bind mount follows a certain syntax of 4 key-value pairs you need to provide to describe the bind mount behavior:

- **`source`:** Path on the host machine. `${localWorkspaceFolder}` is a variable representing your project folder.
- **`target`:** Path inside the container where the host path should be mounted.
- **`type`:** Set to `bind` for bind mounts.
- **`consistency`:** Optional. `cached` can improve performance.

### Dev container CLI

The `devcontainer` CLI tool offers ways to control devcontainers for your workspace from the CLI:

```
  devcontainer open [path]          Open a dev container in VS Code
  devcontainer up                   Create and run dev container
  devcontainer set-up               Set up an existing container as a dev container
  devcontainer build [path]         Build a dev container image
  devcontainer run-user-commands    Run user commands
  devcontainer read-configuration   Read configuration
  devcontainer outdated             Show current and available versions
  devcontainer upgrade              Upgrade lockfile
  devcontainer features             Features commands
  devcontainer templates            Templates commands
  devcontainer exec <cmd> [args..]  Execute a command on a running dev container
```

## Docker Compose

### Intro, compose vs kubernetes

Docker compose is useful for development purposes where you need multiple processes/containers talking to each other, like a server, frontend, and database.

- **Docker compose** handles multiple container interactions with one host
- **Kubernetes** handles multiple container interactions with multiple hosts, so it’s good for scaling

### Compose yaml

Docker compose easily handles networking between containers, meaning exposing database and server ports is as easy as telling which port each container should expose.

It networks different _services_ together, which are the containers docker compose builds for you, which you can specify from an image off of dockerhub or a local Dockerfile from which to build the image.

All docker compose behavior is written in the `docker-compose.yml` file:

```yaml
version: "3"
services:
  web:
    build: . # build image from folder path to dockerfile
    ports:   # export and map port 3000
      - "${LOCAL_PORT}:${CONTAINER_PORT}"
    volumes:
      # mount everything in this folder into the container at /home/node/app path
      - .:/home/node/app
			# you need this to persist node modules
      - /home/node/app/node_modules
      
    links: # create network connection to the db container
      - db # db is dependency. Wait until it is built
      
		# define any environment variables
    environment:
      - MONGO_URI="mongodb://db:27017"
      - CONTAINER_PORT=3000
      - LOCAL_PORT=3000
  db:
    image: mongo:latest
    ports:
      - "27017:27017"
```

The `services` key specifies the different containers to build as subkeys. Here we are making a `web` container from our dockerfile and and a `db` container from the mongo image from dockerhub.

For each service, you can define the behavior of how to manage that container. Here are the most important keys

- `build` : the folder in which the `Dockerfile` is located. Use this if building a container from a dockerfile.
- `ports` : the port forwarding list, in port string form where it’s `"<local-port>:<container-port>"`
- `volumes` : any volumes you want to attach
- `image` : use this key to specify a dockerhub image to build from. You cannot use this if `build` is already specified.
- `links` : this key establishes network connections to other containers via docker neetworks. It also specifies dependency, meaning that the `web` container will not run until the `db` container builds first
- `environment` : defines any environment variables.
- `command`: overrides the `CMD` of the container. This should be an array of strings, each string representing a single word.

#### Reading environment variables

You can define key value pairs either from the `environment` key or get environment variables from an `.env` file with the `env_file` key. You can use both at the same time.

```yaml
services:
  app:
    environment:
      - NODE_ENV=development
      - DATABASE_URL=postgresql://user:password@db:5432/mydatabase
      - API_KEY=${MY_API_KEY} # Read from host environment variable
    env_file:              # Load environment variables from a file
      - .env
```

#### Volumes and bind mounts

You can specify volumes to use in docker compose, and the main advantage of docker compose with volumes is that you can create volumes on the fly, share volumes between services, and attach them easily.

Here are the three ways you refer to bind mount and volumes with docker compose:

- **Named Volumes**: `volume_name:/path/in/container`
- **Bind Mounts**: `/path/on/host:/path/in/container`
- **Bind Mount with Options**: `/path/on/host:/path/in/container:ro` (read-only)

```yml
services:
  db:
    volumes:
      - db_data:/var/lib/postgresql/data # Use a named volume
  app:
    volumes:
      - ./app:/usr/src/app              # Bind mount local source code
      - /var/log/app_logs:/app/logs     # Bind mount host directory for logs
```

#### `depends_on`

You can specify that a service needs another service to run before it before starting using the `depends_on` key. The main use case for this is a web app that needs the database to be up and running first.

```yaml
services:
  app:
    depends_on:
      - db
  web:
    depends_on:
      - app
```

#### restart policy

the `restart` key configures the container's restart policy, which controls the restarting behavior of a container after it gets killed. Here are the different values you can pass:

- `no`: Do not automatically restart.
- `on-failure`: Restart only if the container exits with a non-zero exit code.
- `always`: Always restart, even if the container exits cleanly.
- `unless-stopped`: Always restart unless the container is stopped manually.

```yaml
services:
  app:
	command: ["sh", "exit"]
    restart: unless-stopped
```

### Docker compose CLI

You run docker compose with `docker compose up`, which finds the yaml file and runs the specifications.

- The first time you run docker compose, the images will be built or fetched to create the containers, but after that those images are completely cached.
- To rebuild the images so you can get fresh containers, use the `--build` flag in `docker compose up --build` .

Here's the compose reference:

- `docker compose up`: builds and starts the containers
- `docker compose down`: stops all running containers
- `docker compose ps`: lists all containers belonging to the current compose project
- `docker compose logs`: shows the logs for all the running compose services

You also have commands to run individual services instead of doing all at once, a great use case for testing out services instead of doing the whole shebang.

- `docker compose run <service_name>`: runs the individual service
- `docker compose run <service_name> <command>`: runs the individual service and overrides the `CMD` with the specified command.
- `docker compose ps <service_name>`: provides detailed info about the specified service.

![](https://i.imgur.com/Hx2ay5g.png)

![](https://i.imgur.com/du6cBrf.png)

### Watch mode with docker compose

We can create a docker compose yaml file that has a new watch mode, specifying two actions to take with folderpaths or filepaths in our code:

- `sync`: uses bind mounts to make sure we don't have to rebuild our containers. Whatever folder we point to for syncing, it gets bind mounted.
- `rebuild`: whatever file(s) this action points to, it will rebuild the service automatically when those containers change.

And here are the steps we can take:

1. Have a `develop` key, which specifies what actions to take when certain files in your codebase changes, like rebuilding when the package json changes and then using volumes to sync changes for the rest of the front end code.
2. Run the `docker compose watch` command.

```yaml
# specify the version of docker-compose
version: "3.8"

# define the services/containers to be run
services:
  # define the frontend service
  # we can use any name for the service.
  frontend:
    # we use depends_on to specify that service depends on another service
    # in this case, we specify that the web depends on the api service
    build: .
    ports:
      - 5173:5173
    # specify the environment variables for the web service
    # these environment variables will be available inside the container
    environment:
      VITE_API_URL: <http://localhost:8000>
    # volumes:
    #   - .:/app
    #   - /app/node_modules
    command: npm run dev --host
    # this is for docker compose watch mode
    # anything mentioned under develop will be watched for changes by docker compose watch
    # and it will perform the action mentioned
    develop:
      # we specify the files to watch for changes
      watch:
        # it'll watch for changes in package.json and package-lock.json
        #cand rebuild the container if there are any changes
        - path: ./package.json
          action: rebuild
        - path: ./package-lock.json
          action: rebuild
          # needs target as well (container filesystem)
        - path: ./
          target: /app
          action: sync

```

### Compose examples

#### Server with postgres

The first step is to create the docker file for the server

```Dockerfile
FROM denoland/deno:2.3.3

# Prefer not to run as root.
USER deno

WORKDIR /app

COPY --chown=deno:deno deno.lock ./
# Copy the rest of the source files into the image.
COPY . .

# Run the application.
CMD ["deno", "run", "-A", "main.ts"]
```

The second step is to create the compose yaml:

- We fetch environment variables from the `.env` key, as specified by the `env_file` key. We read the `PORT` environment variable and use that in our port forwarding scheme to make the server accessible through localhost.
- We only start the server service once the `db` service starts, specified by `depends_on`
- We use secrets by specifying a  global `secrets` key, and creating a secret that reads from a text file. We then refer to the secrets we want to use specifically for the service through the service specific `secrets` key.
- We create volumes using the global `volumes` key, and then we can specify a `<volume>:<container-path>` mapping on the specific service `volumes` key.

```yaml
services:
  server:
    build:
      context: .
    # environment:
    #   - PORT=3000
    env_file:
      - .env
    ports:
      - "${PORT}:${PORT}"
    # The commented out section below is an example of how to define a PostgreSQL
    # database that your application can use. `depends_on` tells Docker Compose to
    # start the database before your application. The `db-data` volume persists the
    # database data between container restarts. The `db-password` secret is used
    # to set the database password. You must create `db/password.txt` and add
    # a password of your choosing to it before running `docker-compose up`.
    depends_on:
      db:
        condition: service_healthy
  db:
    image: postgres
    restart: always
    user: postgres
    secrets:
      - db-password
    volumes:
      - db-data:/var/lib/postgresql/data
    environment:
      - POSTGRES_DB=example
      - POSTGRES_PASSWORD_FILE=/run/secrets/db-password
      - POSTGRES_USER=postgres
    expose:
      - 5432
    healthcheck:
      test: ["CMD", "pg_isready"]
      interval: 10s
      timeout: 5s
      retries: 5
volumes:
  db-data:
secrets:
  db-password:
    file: db/password.txt
```

The third step is to correctly access those environment variables through our code:

```ts
import postgres from "https://deno.land/x/postgresjs/mod.js";

// const constants = new Constants();

const sql = postgres({
  host: Deno.env.get("PGHOST") || "localhost",
  port: Deno.env.get("PGPORT") ? parseInt(Deno.env.get("PGPORT")!) : 5432,
  user: Deno.env.get("PGUSER") || "postgres",
  password: Deno.env.get("PGPASSWORD") || undefined,
  database: Deno.env.get("PGDATABASE") || "example",
});

await sql`CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE
)`;
```