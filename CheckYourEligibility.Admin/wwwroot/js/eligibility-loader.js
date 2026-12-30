function checkStatus() {
    const currentContent = document.getElementById("content");
    const url = currentContent?.getAttribute("data-url");

    if (!currentContent || !url) {
        clearInterval(loaderTimer);
        return;
    }

    // Preserve FSM-Admin's tab-specific POST data
    const responseJson = document.getElementById("loader-response")?.value ?? "";
    const parentGuardianJson = document.getElementById("loader-parent")?.value ?? "";

    const body = new URLSearchParams();
    body.append("responseJson", responseJson);
    body.append("parentGuardianJson", parentGuardianJson);

    fetch(url, {
        method: "POST",
        headers: {
            "Content-Type": "application/x-www-form-urlencoded"
        },
        body: body.toString()
    })
        .then(response => {
            // Handle server redirects
            const absoluteUrl = new URL(url, window.location.href).href;

            if (response.url && response.url !== absoluteUrl) {
                clearInterval(loaderTimer);
                window.location.href = response.url;
                return null;
            }

            return response.text();
        })
        .then(html => {
            if (html === null) {
                return;
            }

            const parser = new DOMParser();
            const doc = parser.parseFromString(html, "text/html");
            const newContent = doc.getElementById("content");
            const currentContainer = currentContent.parentElement;
            const newContainer = newContent?.parentElement;

            if (!newContent || !currentContainer || !newContainer) {
                return;
            }

            if (newContent.getAttribute("data-type") !== currentContent.getAttribute("data-type")) {
                currentContainer.innerHTML = newContainer.innerHTML;
                document.title = doc.title;

                // Re-attach print handler
                const printLink = document.getElementById("print-link");
                if (printLink) {
                    printLink.addEventListener("click", (e) => {
                        e.preventDefault();
                        window.print();
                    });
                }

                if (!newContent.getAttribute("data-url")) {
                    clearInterval(loaderTimer);
                }
            }
        })
        .catch(error => {
            console.error("Error fetching status:", error);
        });
}

// Poll the server for status if JavaScript is enabled
var loaderTimer = setInterval(function () {
    checkStatus();
}, 5000);
