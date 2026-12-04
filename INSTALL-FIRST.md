# 🚀 GUIA DE INSTALAÇÃO RÁPIDA

## ⚠️ LEIA PRIMEIRO - INSTALAÇÃO DO NODE.JS

**ANTES DE CONTINUAR**, você precisa instalar o Node.js:

### 1. Baixar Node.js
- Acesse: https://nodejs.org/
- Baixe a versão **LTS** (recomendada)
- Execute o instalador

### 2. Durante a Instalação
**IMPORTANTE**: Marque estas opções:
- ✅ "Add to PATH environment variable"
- ✅ "npm package manager"
- ✅ "Install additional tools for Node.js"

### 3. Após a Instalação
1. **Feche TODOS os terminais/PowerShell abertos**
2. **Reinicie o computador** (recomendado)
3. Abra um novo PowerShell
4. Teste se funcionou:
   ```powershell
   node --version
   npm --version
   ```

### 4. Se Ainda Não Funcionar
1. Abra "Configurações do Sistema" → "Configurações Avançadas"
2. Clique em "Variáveis de Ambiente"
3. Em "Variáveis do Sistema", encontre "Path"
4. Adicione: `C:\Program Files\nodejs`
5. Reinicie o PowerShell

---

## 🎯 PRÓXIMOS PASSOS

Após instalar o Node.js com sucesso:

1. **Leia o README.md completo**
2. **Configure o PostgreSQL**
3. **Execute os comandos de instalação**

---

## ❓ PROBLEMAS COMUNS

### "npm não é reconhecido como comando"
- Node.js não foi instalado corretamente
- PATH não foi configurado
- Terminal não foi reiniciado

### "node não é reconhecido como comando"
- Mesmo problema acima
- Reinstale o Node.js marcando as opções corretas

### Erro de permissão
- Execute o PowerShell como Administrador
- Ou configure as permissões do npm:
  ```powershell
  npm config set prefix %APPDATA%\npm
  ```

---

## 📞 PRECISA DE AJUDA?

1. Verifique se seguiu TODOS os passos acima
2. Reinicie o computador após instalar o Node.js
3. Consulte o README.md para instruções completas
4. Entre em contato com o suporte técnico

**Lembre-se**: O Node.js é OBRIGATÓRIO para este sistema funcionar!