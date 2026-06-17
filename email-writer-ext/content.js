function createAIButton() {
    const button = document.createElement('div');
    button.className = 'T-I J-J5-Ji aoO v7 T-I-atl L3';
    button.style.marginRight = '80px';
    button.innerHTML = 'AI Reply';
    button.setAttribute('role', 'button');
    button.setAttribute('data-tooltip', 'Generate AI Reply');
    return button;
}

function createToneSelector() {
    const toneSelector = document.createElement('select');
    toneSelector.className = 'tone-selector';
    toneSelector.innerHTML = `
        <option value="professional">Professional</option>
        <option value="friendly">Friendly</option>
        <option value="casual">Casual</option>
        <option value="normal">Normal</option>
    `;
    toneSelector.style.marginRight = '10px';
    return toneSelector;
}

function findComposeToolbar() {
    const selectors = [
        '.btC',
        '.aDh',
        '[role="toolbar"]',
        '.gU.Up'
    ];

    for (const selector of selectors) {
        const toolbar = document.querySelector(selector);
        if (toolbar) {
            console.log(`Toolbar found with selector: ${selector}`);
            return toolbar;
        }
    }

    console.log("Toolbar not found with any selector");
    return null;
}

function getEmailContent() {
    const selectors = [
        '.h7',
        '.a3s.aiL',
        '.gmail_quote',
        '[role="presentation"]'
    ];

    for (const selector of selectors) {
        const content = document.querySelector(selector);
        if (content) {
            return content.innerText.trim();
        }
    }

    return '';
}

function waitForComposeBox(retries = 5, delay = 500) {
    return new Promise((resolve, reject) => {
        const checkForComposeBox = (attempt = 0) => {
            const composeBox = document.querySelector('[role="textbox"][contenteditable="true"]');
            if (composeBox) {
                resolve(composeBox);
            } else if (attempt < retries) {
                setTimeout(() => checkForComposeBox(attempt + 1), delay);
            } else {
                reject(new Error('Compose box not found'));
            }
        };
        checkForComposeBox();
    });
}

function injectButton() {
    const existingButton = document.querySelector('.ai-reply-button');
    if (existingButton) existingButton.remove();

    const toolbar = findComposeToolbar();
    if (!toolbar) {
        console.log("Toolbar not found");
        return;
    }

    console.log("Toolbar found, creating AI button and tone selector");

    // Create AI Button
    const button = createAIButton();
    button.classList.add('ai-reply-button');

    // Create Tone Selector
    const toneSelector = createToneSelector();

    // Add event listener to the AI button
    button.addEventListener('click', async () => {
        try {
            button.innerHTML = 'Generating ....';
            button.disabled = true;

            const emailContent = getEmailContent();
            const selectedTone = toneSelector.value; // Get the selected tone

            const response = await fetch('http://localhost:8080/api/email/generator', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    emailContent: emailContent,
                    tone: selectedTone // Pass the selected tone to the API
                })
            });

            if (!response.ok) {
                throw new Error('Api request failed');
            }

            const generatedReply = await response.text();
            const composeBox = await waitForComposeBox();

            if (composeBox) {
                composeBox.focus();
                document.execCommand('insertText', false, generatedReply);
            } else {
                console.error('Compose box was not found');
            }
        } catch (error) {
            console.error(error);
            alert('Failed to generate reply');
        } finally {
            button.innerHTML = 'AI Reply';
            button.disabled = false;
        }
    });

    // Insert tone selector and button into the toolbar
    toolbar.insertBefore(toneSelector, toolbar.firstChild);
    toolbar.insertBefore(button, toolbar.firstChild);
}

const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
        const addedNodes = Array.from(mutation.addedNodes);
        const hasComposeElements = addedNodes.some(node =>
            node.nodeType === Node.ELEMENT_NODE &&
            (node.matches('.aDh, .btC, [role="dialog"]') || node.querySelector('.aDh, .btC, [role="dialog"]'))
        );

        if (hasComposeElements) {
            console.log("Compose window Detected");
            setTimeout(injectButton, 500);
        }
    }
});

observer.observe(document.body, {
    childList: true,
    subtree: true
});