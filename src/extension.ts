import * as vscode from 'vscode';
import axios from 'axios';

const OLLAMA_URL = "http://localhost:11434/api/generate";

const MODELS = {
    REASONING: "llama3:8b",
    CODING: "codellama:13b"
};

async function callModel(model: string, prompt: string) {
    const response = await axios.post(OLLAMA_URL, {
        model: model,
        prompt: prompt,
        stream: false
    });
    return response.data.response;
}

async function classifyTask(input: string): Promise<string> {
    const prompt = `
Classify into one category:
CODE
REASONING

Respond ONLY with CODE or REASONING.

User:
${input}
`;

    const result = await callModel(MODELS.REASONING, prompt);
    return result.toUpperCase().includes("CODE") ? "CODE" : "REASONING";
}

export function activate(context: vscode.ExtensionContext) {

    let disposable = vscode.commands.registerCommand('heist-ai-agent.askAI', async () => {

        const userInput = await vscode.window.showInputBox({
            prompt: "Ask Karthik AI Agent"
        });

        if (!userInput) return;

        vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: "Karthik AI Thinking...",
            cancellable: false
        }, async () => {

            const taskType = await classifyTask(userInput);
            const model = taskType === "CODE" ? MODELS.CODING : MODELS.REASONING;

            const activeEditor = vscode.window.activeTextEditor;
            const selectedText = activeEditor?.document.getText(activeEditor.selection) || "";

            const finalPrompt = `
You are an advanced AI assistant.

User Request:
${userInput}

Selected Code Context:
${selectedText}
`;

            const response = await callModel(model, finalPrompt);

            const doc = await vscode.workspace.openTextDocument({
                content: response,
                language: taskType === "CODE" ? "typescript" : "markdown"
            });

            vscode.window.showTextDocument(doc);
        });
    });

    context.subscriptions.push(disposable);
}

export function deactivate() {}