// ============================================================
//  CONFIGURAÇÃO DA RIFA
// ============================================================
// Cole abaixo a URL do "App da Web" gerada pelo Google Apps Script
// (termina em /exec). Veja o passo a passo no README.md.
//
// Enquanto estiver vazia, a página funciona em MODO DEMONSTRAÇÃO:
// as reservas ficam salvas apenas no navegador de quem testou.
// ============================================================
window.RIFA_CONFIG = {
  SCRIPT_URL: "https://script.google.com/macros/s/AKfycbzG3dQcT5E5k9ivSfqaepKlbVjON8Q3nuWr5e6Bgg4TRbfltempBjVOivceUDHnRIU/exec",

  // Intervalo (em segundos) para atualizar os números escolhidos
  ATUALIZAR_A_CADA: 20,

  // Mensagem exibida depois que a pessoa reserva um número
  MENSAGEM_SUCESSO:
    "Lembre-se: 1 pacote de fralda (M ou G) + 1 mimo, com entrega até 15/01/2027. O sorteio será em 20/01/2027. Boa sorte! 🍀",

  // Onde entregar a fralda + mimo (aparece depois da escolha do número)
  ENDERECO_ENTREGA:
    "Portaria do Edifício Ipê — Av. Engenheiro Domingos Ferreira, nº 3309, Boa Viagem, Recife-PE",
  OBS_ENTREGA: "ou diretamente a um dos papais ou vovôs.",
  LINK_MAPA:
    "https://www.google.com/maps/search/?api=1&query=Av.+Engenheiro+Domingos+Ferreira,+3309,+Boa+Viagem,+Recife-PE"
};
