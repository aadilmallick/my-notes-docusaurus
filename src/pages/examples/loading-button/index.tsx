import React, { useEffect } from "react";
import Layout from "@theme/Layout";
import BrowserOnly from "@docusaurus/BrowserOnly";

const sleep = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

class LoadingButton {
  private isLoading = false;

  constructor(private button: HTMLButtonElement) {}

  onClick(cb: () => void | Promise<void>) {
    const button = this.button;

    const handleClick = async () => {
      if (this.isLoading) return;
      this.isLoading = true;

      button.classList.add("loading");
      const loaderContainer = document.createElement("div");
      loaderContainer.classList.add("loader-container");
      loaderContainer.innerHTML = `
            <div class="dot" style="--num:1;"></div>
            <div class="dot" style="--num:2;"></div>
            <div class="dot" style="--num:3;"></div>
        `;
      button.appendChild(loaderContainer);

      try {
        await cb();
      } finally {
        button.classList.remove("loading");
        loaderContainer.remove();
        this.isLoading = false;
      }
    };

    button.addEventListener("click", handleClick);
    return () => button.removeEventListener("click", handleClick);
  }
}

const MyComponent = () => {
  const ref = React.useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!ref.current) return;

    const button = new LoadingButton(ref.current);
    return button.onClick(async () => {
      await sleep(5000);
    });
  }, []);

  return (
    <Layout>
      <div id="loading">
        <button className="loadingBtn" ref={ref}>
          login
        </button>
      </div>
    </Layout>
  );
};

const index = () => {
  return <BrowserOnly>{() => <MyComponent />}</BrowserOnly>;
};

// Docusauraus react components must be a default export
export default index;
