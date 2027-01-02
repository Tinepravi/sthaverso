# 🌌 STHAVERSO — Universo Literário Oficial

> *"A vida nunca ofereceu vencedores ou derrotados. Apenas consequências."*  
> *"Primeiro o leitor sofre. Depois ele entende. Nunca o contrário."*

Portal oficial do **Sthaverso**, criado pelo escritor brasileiro **Tiago Pinheiro de Oliveira Neto** (`Tinepravi`). O repositório reúne o catálogo completo de obras publicadas, enciclopédia interativa de lore, trilhas de leitura, projetos em desenvolvimento, matriz sonora original e o aplicativo web do **Desafio 75 Dias**.

🌐 **Site Oficial:** [tinepravi.github.io/sthaverso](https://github.io)  
🔥 **Desafio 75 Dias:** [tinepravi.github.io/sthaverso/desafio75dias/](https://github.io)

---

## ✨ O Que Você Encontra Neste Portal

### 📚 Catálogo & Lore Interativo
- **Vitrine de Obras Publicadas:** Fichas completas com sinopse, capa, estatísticas narrativas, motivações de bastidores e links oficiais de aquisição (Clube de Autores).
- **Explorador de Lore:** Sistema de busca em tempo real por personagens, locais, conceitos e entidades canônicas interconectadas entre os livros.
- **Filtro por Sagas:** Navegação dinâmica entre as diferentes frentes e séries do universo.

### 🧭 Guia de Ordem de Leitura
- Todos os livros do Sthaverso foram concebidos como **obras independentes** — você pode iniciar por qualquer título.
- Para leitores que desejam acompanhar a evolução das conexões desde a raiz, a aba **Guia de Leitura** apresenta trilhas organizadas passo a passo pelo autor.

### 🛠️ Em Desenvolvimento & Bastidores
- **Projetos em Andamento:** Acompanhamento transparente das próximas narrativas em fase de escrita e expansão, sem spoilers da trama.
- **Sobre o Autor:** Filosofia criativa, origens do universo e inspirações por trás de cada obra.

### 🎵 Rádio Sthaverso — Matriz Sonora
- Catálogo musical oficial do álbum conceitual ***Cinza e Chão*** e músicas temáticas compostas para os livros do Sthaverso, com player integrado.

### 💬 Comunidade & Mural de Leitores
- Espaço interativo via **Giscus (GitHub Discussions)** para leitores compartilharem teorias, impressões de leitura e perguntas diretamente com o autor.

---

## 🔥 Subprojeto Integrado: Desafio 75 Dias (`/desafio75dias`)

Aplicação web completa hospedada dentro do ecossistema para acompanhamento de hábitos, evolução física e bolão entre participantes, desenvolvida com **HTML5, CSS3, JavaScript (ES Modules)** e **Firebase (Authentication + Cloud Firestore)**:

- ✅ **Checklist Diário de 5 Metas:** Alimentação limpa, exercício físico com foto comprobatória, 3L de água, leitura diária e registro fotográfico.
- 🛡️ **Sistema Antifraude:** Edição permitida apenas no dia vigente, trava de objetivo e peso inicial após o início e exigência de pesagem inicial/final.
- 🏆 **Ranking em Tempo Real:** Pontuação combinada por assiduidade e evolução de peso (perda ou ganho de massa magra).
- 🔒 **Painel Privado de Saúde & IMC:** Cálculo automático de peso ideal, classificação OMS, IMC atual e barra de progresso pessoal visível apenas para o dono da ficha.
- 💬 **Interação Social:** Mural contínuo do grupo, curtidas com miniaturas de perfil, comentários públicos por dia e mensagens privadas entre participantes.
- 💰 **Gestão do Bolão:** Controle administrativo de cotas e pagamento via Pix integrado.

---

## 🗂️ Estrutura do Repositório

```text
sthaverso/
├── index.html          # Página principal do Universo Literário Sthaverso
├── style.css           # Identidade visual e layout responsivo
├── script.js           # Motor de vitrine, busca de lore, modal e Rádio Sthaverso
├── favicon.png         # Brasão oficial Sthaverso
├── capas/              # Capas oficiais das obras publicadas e em desenvolvimento
├── dados/              # Arquivos JSON sincronizados pelo Sthalino Editorial
│   ├── obras.json
│   ├── lore_sthaverso.json
│   └── universo_extra.json
└── desafio75dias/      # Aplicação web do Desafio 75 Dias (Firebase + Firestore)
    ├── index.html
    └── config.js


✍️ Autor

Tiago Pinheiro de Oliveira Neto (@Tinepravi)
Criador do Sthaverso e desenvolvedor do ecossistema Sthalino Editorial.
© 2026–2027 Sthaverso • Todos os direitos reservados.

---

### Como publicar agora no GitHub:
1. Clique no botão verde **`Add a README`** que aparece no print.
2. Cole todo o conteúdo acima no editor.
3. Clique em **`Commit changes...`** no canto superior direito.

*(Nota: como o `atualizar_site.py` roda `git add .` e `git push` da sua pasta local `C:\Sthalino_Editorial\site_sthaverso`, lembre-se de rodar um `git pull` na pasta local antes do próximo `atualizar_site.py`, ou criar o `README.md` diretamente dentro de `C:\Sthalino_Editorial\site_sthaverso\README.md` para ele já sincronizar automaticamente!)*
