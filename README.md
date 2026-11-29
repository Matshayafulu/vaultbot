# The Beauty Vault — VaultBot

Your Beauty. Your Time. Your Vault.

## Local Testing Instructions
1. Install dependencies:
   ```bash
   npm install
   ```
2. Run automated tests:
   ```bash
   npm run test
   ```
3. Start local preview server:
   ```bash
   npm run dev
   ```

## Hosting on GitHub Pages (Free via Push)
1. Create a new repository on GitHub (e.g., `vaultbot`).
2. Push this project code to your `main` branch:
   ```bash
   git init
   git branch -M main
   git remote add origin https://github.com/<your-username>/vaultbot.git
   git add .
   git commit -m "Initial VaultBot release"
   git push -u origin main
   ```
3. Go to your GitHub repository **Settings → Pages**:
   * Set **Source** to **GitHub Actions**.
4. GitHub Actions will automatically test, build, and deploy your chatbot live at `https://<your-username>.github.io/vaultbot/`.
