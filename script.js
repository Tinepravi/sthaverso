let todasObras = [];
let baseLore = [];

document.addEventListener("DOMContentLoaded", async () => {
    await carregarDados();
    configurarBusca();
    configurarModal();
});

async function carregarDados() {
    try {
        const [resObras, resLore] = await Promise.all([
            fetch("dados/obras.json"),
            fetch("dados/lore_sthaverso.json")
        ]);
        todasObras = await resObras.json();
        baseLore = await resLore.json();

        gerarFiltrosSaga();
        renderizarObras(todasObras);
    } catch (erro) {
        console.error("Erro ao carregar os JSONs:", erro);
        document.getElementById("vitrine-obras").innerHTML = 
            "<p>Execute o script Python ou rode via servidor local para visualizar o catálogo.</p>";
    }
}

function gerarFiltrosSaga() {
    const container = document.getElementById("filtros-sagas");
    const sagas = [...new Set(todasObras.map(o => o.saga).filter(Boolean))];

    sagas.forEach(saga => {
        const btn = document.createElement("button");
        btn.className = "filtro-btn";
        btn.textContent = saga;
        btn.dataset.saga = saga;
        container.appendChild(btn);
    });

    document.querySelectorAll(".filtro-btn").forEach(btn => {
        btn.addEventListener("click", (e) => {
            document.querySelectorAll(".filtro-btn").forEach(b => b.classList.remove("ativo"));
            e.target.classList.add("ativo");
            const sagaSelecionada = e.target.dataset.saga;
            
            if (sagaSelecionada === "todas") {
                renderizarObras(todasObras);
            } else {
                renderizarObras(todasObras.filter(o => o.saga === sagaSelecionada));
            }
        });
    });
}

function renderizarObras(lista) {
    const vitrine = document.getElementById("vitrine-obras");
    vitrine.innerHTML = "";

    lista.forEach(obra => {
        const card = document.createElement("article");
        card.className = "card-obra";

        const btnVenda = obra.link_venda 
            ? `<a href="${obra.link_venda}" target="_blank" class="btn-acao btn-comprar">Ler / Adquirir no Clube de Autores</a>` 
            : "";
        
        const btnYoutube = obra.link_youtube 
            ? `<a href="${obra.link_youtube}" target="_blank" class="btn-acao btn-youtube">Ouvir Tema / Ver Capa no YouTube</a>` 
            : "";

        card.innerHTML = `
            <img src="${obra.capa_url || 'capas/padrao.jpg'}" alt="Capa de ${obra.titulo}" class="card-capa" style="cursor: pointer;">
            <div class="card-corpo">
                <span class="card-saga">${obra.saga || obra.genero || 'Sthaverso'}</span>
                <h2 class="card-titulo" style="cursor: pointer;">${obra.titulo}</h2>
                <p class="card-sinopse">${obra.sinopse || 'Clique para ver os detalhes da obra.'}</p>
                <div class="card-acoes">
                    <button type="button" class="btn-acao btn-detalhes">Ver Sinopse e Detalhes</button>
                    ${btnVenda}
                    ${btnYoutube}
                </div>
            </div>
        `;

        card.querySelector(".card-capa").addEventListener("click", () => abrirDetalhesObra(obra));
        card.querySelector(".card-titulo").addEventListener("click", () => abrirDetalhesObra(obra));
        card.querySelector(".btn-detalhes").addEventListener("click", () => abrirDetalhesObra(obra));

        vitrine.appendChild(card);
    });
}

function abrirDetalhesObra(obra) {
    const modal = document.getElementById("modal-obra");
    document.getElementById("modal-capa").src = obra.capa_url || "capas/padrao.jpg";
    document.getElementById("modal-saga").textContent = `${obra.saga || 'Sthaverso'} ${obra.genero ? '• ' + obra.genero : ''}`;
    document.getElementById("modal-titulo").textContent = obra.titulo;
    
    const statsEl = document.getElementById("modal-stats");
    statsEl.textContent = obra.estatisticas ? `Escopo catalogado: ${obra.estatisticas}` : "";
    statsEl.style.display = obra.estatisticas ? "block" : "none";

    document.getElementById("modal-sinopse").textContent = obra.sinopse || "Sinopse em breve.";

    const entidadesObra = baseLore
        .filter(item => item.obras && item.obras.includes(obra.titulo))
        .map(item => item.nome)
        .slice(0, 15);

    const boxPersonagens = document.getElementById("modal-personagens");
    if (entidadesObra.length > 0) {
        boxPersonagens.innerHTML = `<strong style="color: #c084fc;">Elementos e Personagens desta obra:</strong><br>${entidadesObra.join(", ")}`;
        boxPersonagens.style.display = "block";
    } else {
        boxPersonagens.style.display = "none";
    }

    const boxAcoes = document.getElementById("modal-acoes");
    let botoesHtml = "";
    if (obra.link_venda) {
        botoesHtml += `<a href="${obra.link_venda}" target="_blank" class="btn-acao btn-comprar">Ler / Adquirir no Clube de Autores</a>`;
    }
    if (obra.link_youtube) {
        botoesHtml += `<a href="${obra.link_youtube}" target="_blank" class="btn-acao btn-youtube">Ouvir Tema / Ver Capa no YouTube</a>`;
    }
    boxAcoes.innerHTML = botoesHtml;

    modal.classList.remove("oculto");
}

function configurarModal() {
    const modal = document.getElementById("modal-obra");
    const btnFechar = document.getElementById("fechar-modal");

    btnFechar.addEventListener("click", () => modal.classList.add("oculto"));
    modal.addEventListener("click", (e) => {
        if (e.target === modal) modal.classList.add("oculto");
    });
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") modal.classList.add("oculto");
    });
}

function configurarBusca() {
    const input = document.getElementById("campo-busca");
    const btn = document.getElementById("btn-buscar");

    const executarBusca = () => {
        const termoBruto = input.value.toLowerCase().trim();
        const boxResultado = document.getElementById("resultado-lore");

        if (!termoBruto) {
            boxResultado.classList.add("oculto");
            return;
        }

        const palavrasIgnoradas = ["quais", "qual", "obras", "obra", "livros", "livro", "tem", "aparece", "sobre", "quem", "é", "o", "a", "os", "as", "de", "do", "da", "em", "no", "na", "?"];
        const termosLimpos = termoBruto
            .replace(/[?.,!]/g, "")
            .split(" ")
            .filter(p => !palavrasIgnoradas.includes(p))
            .join(" ");

        const buscaFinal = termosLimpos || termoBruto;

        const encontrados = baseLore.filter(item => 
            item.nome.toLowerCase().includes(buscaFinal) || 
            (item.descricao && item.descricao.toLowerCase().includes(buscaFinal))
        );

        boxResultado.classList.remove("oculto");

        if (encontrados.length === 0) {
            boxResultado.innerHTML = `<p>Nenhum registro público encontrado para <strong>"${buscaFinal}"</strong> no arquivo do Sthaverso.</p>`;
            return;
        }

        boxResultado.innerHTML = encontrados.map(item => `
            <div style="margin-bottom: 12px;">
                <strong>${item.nome}</strong> <span style="color: #06b6d4; font-size: 0.85rem;">(${item.tipo})</span>
                <p style="font-size: 0.9rem; color: #d1d5db; margin: 4px 0;">${item.descricao}</p>
                <p style="font-size: 0.85rem; color: #c084fc;"><strong>Obras:</strong> ${item.obras.join(", ")}</p>
            </div>
        `).join("<hr style='border-color: rgba(255,255,255,0.1); margin: 10px 0;'>");
    };

    btn.addEventListener("click", executarBusca);
    input.addEventListener("keypress", (e) => {
        if (e.key === "Enter") executarBusca();
    });
}
