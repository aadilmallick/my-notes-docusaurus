## Cloudflare tunnels

The `cloudflared` CLI tool is an ngrok equivalent that creates an outbound-only encrypted tunnel from your computer to Cloudflare’s edge network, allowing visitors to reach your local web app via a real domain name an on HTTPS.

Here are the steps:

1. Install `cloudflared` CLI:

```bash
brew install cloudflared
```

2. Go to the [Cloudflare Zero Trust Dashboard](https://one.dash.cloudflare.com/) and turn on zero trust.
3. Navigate to **Networks** > **Tunnels** and click **Create a tunnel**.
4. Select **Cloudflared** as the connector type and give your tunnel a name (e.g., `home-lab`).
5. Cloudflare will display a command containing a unique authentication token:

```bash
sudo cloudflared service install <YOUR_TOKEN>
```

6. Copy and run that command in the terminal of your host machine. This installs cloudflared as a background service that starts automatically on boot.
7. Click Next in the dashboard to configure a Public Hostname.
8. Subdomain & Domain: Enter where you want people to visit
9. Service: Select HTTP and enter your local address (e.g., localhost:3000).
10. Click Save tunnel.