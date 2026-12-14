// Modelo BASE de contrato. Não é aconselhamento jurídico: revisem com um advogado antes de usar.
// Campos entre {{ }} são preenchidos automaticamente; [colchetes] devem ser completados por vocês em Configurações.
export const CONTRATO_MODELO = `CONTRATO DE PRESTAÇÃO DE SERVIÇOS FOTOGRÁFICOS

CONTRATADA: {{estudio.nome}}, {{estudio.documento}}, {{estudio.endereco}}.
CONTRATANTE: {{cliente.nome}}, CPF {{cliente.cpf}}, residente em {{cliente.endereco}}, telefone {{cliente.telefone}}, e-mail {{cliente.email}}.

1. OBJETO
Prestação de serviços de fotografia para o evento "{{cliente.tipo_servico}}", em {{cliente.data_evento}}, no local {{cliente.local_evento}}, conforme o orçamento aceito:
{{orcamento.itens}}

2. VALOR E PAGAMENTO
Valor total: {{orcamento.total}}.
Forma de pagamento: [descrever sinal, parcelas e datas].

3. ENTREGA
[Prazo e forma de entrega das fotos, quantidade de fotos editadas, seleção pelo cliente.]

4. REMARCAÇÃO E CANCELAMENTO
[Regras de remarcação, desistência e devolução de valores, conforme a política do estúdio.]

5. DIREITO DE IMAGEM E USO DAS FOTOS
[Autorização (ou não) para uso das imagens no portfólio e nas redes sociais do estúdio.]

6. DISPOSIÇÕES GERAIS
[Foro, casos de força maior e demais condições.]

As partes declaram que leram e concordam com este contrato, aceito eletronicamente pelo CONTRATANTE, com registro de nome, CPF, data, hora e endereço de IP.

{{estudio.cidade}}, {{hoje}}.`;
