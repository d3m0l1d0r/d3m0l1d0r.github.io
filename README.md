# Knowledge OS
O aplicativo abre no ReadTrack. Escolha Leitor de PDF, selecione um PDF e use o menu Destaques para acessar as marcações, o sumário e os marcadores. As opções de estudo e de exportação ficam nas Configurações do ReadTrack. O cadastro, os documentos e a leitura ficam no IndexedDB do navegador. A primeira execução importa registros reconhecidos do localStorage da versão anterior quando o endereço do aplicativo é o mesmo.

## Executar offline
Extraia todo o ZIP. Com Python 3, rode `python -m http.server 3000 --bind 127.0.0.1` na pasta extraída e abra http://localhost:3000. Mantenha o mesmo endereço e perfil de navegador para acessar a biblioteca. O diretório ocr contém o mecanismo e o modelo em português; a leitura de imagens é feita por página. O modelo é carregado apenas ao solicitar OCR.

## Praticar e exportar
No Obsidian, coloque o Markdown e o PDF de mesmo nome no cofre para usar os links de página. Exportar PDF destacado gera uma nova cópia com os destaques gravados na página.

Backup automático requer um navegador compatível e uma escolha inicial do arquivo. O download e a restauração manual usam JSON. O navegador decide se concede armazenamento persistente.

## Reconstruir
Na pasta do projeto, execute npm ci e npm run build. O resultado fica em dist.
