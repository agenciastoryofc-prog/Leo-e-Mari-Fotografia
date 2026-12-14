// Modelo do contrato da Léo & Mari (texto do estúdio). Campos entre {{ }} são preenchidos no formulário
// "Gerar contrato"; os do estúdio vêm de Configurações. Linhas cujo campo ficar vazio são omitidas.
export const CONTRATO_MODELO = `CONTRATO DE PRESTAÇÃO DE SERVIÇOS FOTOGRÁFICOS

CONTRATADA: {{estudio.razao}}, pessoa jurídica de direito privado, inscrita no CNPJ nº {{estudio.documento}}, com sede em {{estudio.endereco}}, telefone {{estudio.telefone}}, e-mail {{estudio.email}}, doravante denominada CONTRATADA.

CONTRATANTE:
- Nome da noiva: {{noiva.nome}}
- CPF da noiva: {{noiva.cpf}}
- Telefone da noiva: {{noiva.telefone}}
- Nome do noivo: {{noivo.nome}}
- CPF do noivo: {{noivo.cpf}}
- Telefone do noivo: {{noivo.telefone}}
- Endereço completo do contratante: {{contratante.endereco}}
- Data do evento: {{evento.data}}
- Endereço com detalhes do evento: {{evento.endereco}}
- Horário de início: {{evento.horario}}
- Serviço contratado: {{evento.servico}}
- E-mail para contrato: {{contratante.email}}
- Observações: {{evento.observacoes}}

As partes celebram o presente contrato, regido pelas cláusulas abaixo e pela legislação brasileira aplicável.

1. OBJETO E DADOS DO EVENTO
Noivos/clientes: {{contratante.nomes}}
Data do evento: {{evento.data}}
Horário inicial: {{evento.horario}}
Tempo de cobertura: {{evento.tempo_cobertura}}
Cerimônia: {{evento.local_cerimonia}}
Recepção: {{evento.local_recepcao}}
Pacote contratado: {{evento.pacote}}
Serviços inclusos: {{evento.servicos_inclusos}}
Equipe prevista: {{evento.equipe}}

1.1. A cobertura limita-se aos serviços, locais, horários e duração acima descritos. Qualquer inclusão posterior dependerá de disponibilidade, orçamento complementar e aceite escrito.
1.2. A CONTRATADA realizará a seleção e a edição das imagens segundo sua linguagem artística e técnica. Não estão incluídos arquivos brutos (RAW), fotos descartadas, projetos editáveis ou entrega integral de todos os disparos.

2. VALOR, RESERVA E PAGAMENTO
2.1. Valor total do contrato: {{valor.total}}.
2.2. Para reserva definitiva da data, foi acordado pagar o valor de {{valor.sinal_percentual}} na data {{valor.sinal_data}}, no valor total de {{valor.sinal}}. Valor restante de {{valor.restante_percentual}} equivalente a {{valor.restante}}, será pago em até 15 dias antes da data do evento ({{valor.restante_data}}).
2.3. A data somente será considerada reservada após a assinatura deste instrumento e a confirmação do pagamento do sinal.
2.4. Pagamentos poderão ser realizados por PIX, transferência ou cartão, conforme condições informadas. Taxas de parcelamento, quando existentes, serão apresentadas antes da contratação.
2.5. Em caso de atraso, poderão incidir multa moratória de 2% sobre a parcela vencida e juros de 1% ao mês, calculados proporcionalmente, sem prejuízo da suspensão da entrega e, se o saldo não estiver quitado até o evento, da suspensão da cobertura.
2.6. Chave PIX: {{estudio.pix}}.

3. ALTERAÇÃO DE DATA, HORÁRIO OU LOCAL
3.1. Toda alteração deverá ser solicitada por escrito. A mudança de data depende da disponibilidade da CONTRATADA e somente produzirá efeito após confirmação escrita e assinatura de termo aditivo.
3.2. Sendo a nova data disponível, os valores pagos serão transferidos para ela. Poderá haver atualização de preço quando: (a) a nova data ocorrer em outro ano; (b) o novo local aumentar custos; (c) houver alteração de equipe, duração ou serviços; ou (d) a remarcação ocorrer para período superior a 06 meses da data original.
3.3. Caso a CONTRATADA não tenha disponibilidade para a nova data escolhida pelo CONTRATANTE, a situação será tratada como cancelamento pelo CONTRATANTE, aplicando-se a Cláusula 4.
3.4. Mudanças de horário ou local comunicadas com menos de 30 dias poderão ser recusadas quando afetarem a logística da equipe. Custos adicionais de deslocamento, pedágio, estacionamento, hospedagem, alimentação ou contratação de equipe serão cobrados mediante informação prévia.
3.5. A tolerância para atraso do evento não amplia automaticamente o horário contratado. O período de cobertura contará a partir do horário acordado, salvo ajuste escrito.

4. CANCELAMENTO, DESISTÊNCIA E DIREITO DE ARREPENDIMENTO
4.1. Quando o contrato for celebrado fora do estabelecimento comercial ou por meio eletrônico, o CONTRATANTE poderá exercer o direito de arrependimento no prazo legal de 7 (sete) dias, contado da contratação, com restituição integral dos valores pagos, observada a legislação aplicável.
4.2. Após esse prazo, o sinal de reserva poderá ser retido para compensar a indisponibilização da data, trabalhos administrativos e oportunidades recusadas, respeitados os limites legais e a proporcionalidade.
4.3. Se o cancelamento ocorrer a menos de 60 dias do evento, será devido o equivalente a 50% do valor total do contrato; a menos de 30 dias, 70% do valor total. Valores já pagos serão abatidos. Caso serviços já tenham sido realizados, seus custos também serão considerados.
4.4. O cancelamento deverá ser formalizado por escrito. A ausência de comunicação, o não comparecimento ou a impossibilidade de realização por fato imputável ao CONTRATANTE serão tratados como cancelamento.
4.5. Caso a CONTRATADA cancele sem motivo de força maior e sem apresentar substituto tecnicamente compatível aceito pelo CONTRATANTE, devolverá os valores correspondentes aos serviços não prestados.

5. CASO FORTUITO, FORÇA MAIOR E IMPEDIMENTO
5.1. Em caso de doença incapacitante, acidente, luto, calamidade, interdição, evento climático severo, restrição pública, falha grave de transporte ou outro fato inevitável alheio à vontade das partes, será priorizada a remarcação, sem penalidade, conforme disponibilidade.
5.2. Se a remarcação não for possível, as partes ajustarão a restituição dos valores relativos aos serviços não executados, descontadas despesas comprovadamente realizadas e serviços já prestados.
5.3. A CONTRATADA poderá indicar profissional substituto de qualificação compatível, preservando o padrão contratado, mediante comunicação ao CONTRATANTE.

6. OBRIGAÇÕES DA CONTRATADA
6.1. Executar os serviços com zelo, técnica e equipamentos adequados, mantendo postura profissional.
6.2. Entregar uma prévia em até 7 dias úteis, quando incluída no pacote, e o material final em 30 a 40 dias úteis após o evento, contados do primeiro dia útil seguinte, ressalvados casos de força maior, alta demanda excepcional ou pendências do CONTRATANTE.
6.3. Entregar o material em formato digital por galeria/link online. Álbum, impressão, pen drive, vídeo, reels ou outros produtos somente estarão incluídos quando expressamente descritos na Cláusula 1.
6.4. Comunicar com razoável antecedência qualquer impedimento relevante e adotar medidas possíveis para reduzir prejuízos.

7. OBRIGAÇÕES DO CONTRATANTE
7.1. Fornecer informações verdadeiras, cronograma, endereços, contatos do cerimonial e regras dos locais com antecedência mínima de 15 dias.
7.2. Obter autorizações de acesso, credenciamento e permissão para fotografar nos locais do evento, bem como informar restrições de celebrantes, igrejas, cartórios, casas de festas ou outros fornecedores.
7.3. Garantir condições seguras de trabalho, vedadas agressões, assédio, ameaças ou risco aos profissionais e equipamentos. Nessas situações, a equipe poderá interromper a cobertura sem que isso configure inadimplemento.
7.4. Designar pessoa ou cerimonial responsável por reunir familiares, padrinhos e convidados para fotos protocolares.
7.5. Providenciar refeição adequada para a equipe quando a permanência total, incluindo cobertura contínua no evento, ultrapassar 3 horas.

8. DESLOCAMENTO, VIAGEM E DESPESAS
8.1. Eventos fora da região do Vale do Aço estão sujeitos a taxa de deslocamento previamente indicada no orçamento, de R$ 100,00, podendo ser paga até uma semana antes do evento, valendo o mesmo para o ensaio pré-wedding.
8.2. Alterações de local após a contratação poderão gerar complemento por quilometragem, combustível, pedágio, estacionamento, hospedagem e alimentação.
8.3. Quando houver pré-wedding, making of ou casamento civil em dia ou local distinto, cada deslocamento será calculado separadamente, salvo indicação expressa no orçamento.

9. ATRASOS, HORAS EXTRAS E ALTERAÇÕES NO CRONOGRAMA
9.1. Atrasos do CONTRATANTE, convidados, cerimonial ou demais fornecedores não obrigam a CONTRATADA a ultrapassar o horário contratado nem garantem a realização de todas as fotos planejadas.
9.2. A permanência além do período contratado dependerá da disponibilidade da equipe e será cobrada à razão de 20% do valor do serviço contratado por hora ou fração iniciada, mediante autorização do CONTRATANTE ou responsável indicado.
9.3. A CONTRATADA não se responsabiliza por momentos não registrados em razão de atrasos, mudanças sem aviso, restrições do local, interferência de terceiros, obstrução da equipe ou ausência das pessoas que deveriam participar das fotos.

10. FOTOS PROTOCOLARES E FUNÇÕES DE CERIMONIAL
10.1. A equipe de fotografia é responsável pelo registro das imagens e não exerce atividades de cerimonial, organização de entradas, acomodação de convidados, formação de filas ou coordenação geral do evento.
10.2. A reunião e organização de familiares, padrinhos e grupos para fotos protocolares deverá ser realizada pelo cerimonial ou por pessoa indicada pelos noivos.
10.3. Caso seja solicitado que integrante da equipe assuma essa organização, o serviço dependerá de disponibilidade e será cobrado separadamente, mediante aceite prévio. Essa atividade não substitui o trabalho de cerimonialista, de suma importância para um evento. Valor para exercer função de cerimonial na recepção: R$ 550,00.

11. SELEÇÃO, EDIÇÃO, ENTREGA E GUARDA DOS ARQUIVOS
11.1. A quantidade de imagens varia conforme duração, dinâmica, condições do evento e pacote. Não há garantia de fotografia de todas as pessoas, objetos ou acontecimentos.
11.2. O tratamento inclui ajustes autorais de cor, luz, enquadramento e acabamento. Manipulações complexas, remoção de pessoas, troca de cenário ou retoques extensos serão orçados à parte.
11.3. O link de entrega permanecerá disponível por 90 dias. O CONTRATANTE deverá baixar e realizar cópias de segurança dentro desse prazo.
11.4. A CONTRATADA manterá cópia de segurança pelo prazo mínimo de 90 dias após a entrega final. Depois desse período, não haverá obrigação de armazenamento ou recuperação.
11.5. A entrega poderá ser suspensa enquanto houver saldo, documentos ou escolhas pendentes.

12. LIMITAÇÕES TÉCNICAS E RESPONSABILIDADE
12.1. A CONTRATADA adotará medidas razoáveis de segurança e redundância. Em caso raro de perda parcial ou total causada por falha técnica inevitável, roubo, dano, corrupção de arquivos ou evento fora de seu controle, a responsabilidade ficará limitada, conforme o caso concreto e a legislação aplicável, à restituição proporcional do serviço afetado, sem exclusão de direitos legalmente indisponíveis.
12.2. A CONTRATADA não responde por qualidade prejudicada por iluminação proibida ou insuficiente, fumaça excessiva, decoração, laser dirigido ao equipamento, restrições de posicionamento, interferência de celulares, convidados ou outros profissionais.
12.3. Danos causados intencionalmente ou por negligência de convidados aos equipamentos deverão ser ressarcidos pelo responsável, sem prejuízo da interrupção da cobertura por segurança.

13. DIREITOS AUTORAIS, USO DAS IMAGENS E PRIVACIDADE
13.1. Os direitos autorais das fotografias pertencem ao autor, nos termos da legislação aplicável. O CONTRATANTE recebe licença de uso pessoal e familiar, podendo publicar as imagens em redes sociais, preservando a integridade da obra e sem exploração comercial.
13.2. Uso comercial por terceiros, fornecedores, empresas ou veículos dependerá de autorização prévia e escrita da CONTRATADA.
13.3. Autorização para portfólio e divulgação da CONTRATADA: o CONTRATANTE escolhe, no momento da assinatura, entre AUTORIZO o uso de imagens dos contratantes em portfólio, site, redes sociais, mostras e materiais institucionais da CONTRATADA, ou NÃO AUTORIZO o uso público das imagens dos contratantes, sem que essa escolha altere o preço ou a execução do serviço. A escolha fica registrada junto à assinatura.
13.4. Imagens de convidados poderão integrar registros gerais do evento, observados os direitos de personalidade e pedidos específicos devidamente comunicados.
13.5. Os dados pessoais serão utilizados para execução do contrato, contato, cobrança, emissão de documentos e entrega, com acesso restrito e guarda pelo tempo necessário ao cumprimento de obrigações legais e contratuais.

14. COMUNICAÇÕES E ALTERAÇÕES CONTRATUAIS
14.1. Serão consideradas válidas as comunicações realizadas pelos e-mails e números de WhatsApp informados neste contrato, desde que permitam identificar remetente, conteúdo e data.
14.2. Qualquer alteração de pacote, data, local, preço ou serviço deverá constar de termo aditivo ou confirmação escrita aceita pelas partes.
14.3. Tolerância eventual de uma parte não significará renúncia de direito nem alteração permanente do contrato.

15. RESCISÃO POR CONDUTA OU RISCO
15.1. A CONTRATADA poderá rescindir ou interromper os serviços diante de agressão, ameaça, assédio, discriminação, risco à integridade física, exigência ilícita, inadimplência relevante ou alteração substancial não aceita.
15.2. Nesses casos, serão apurados os serviços já executados, despesas realizadas e valores devidos, assegurada comunicação fundamentada e observada a legislação aplicável.

16. DISPOSIÇÕES FINAIS E FORO
16.1. Este instrumento substitui entendimentos anteriores sobre o mesmo objeto. Orçamento, proposta, mensagens e termo aditivo expressamente aceitos passam a integrá-lo.
16.2. A eventual invalidade de uma cláusula não prejudicará as demais.
16.3. As partes buscarão solução amigável antes de medida judicial. Fica eleito o foro legalmente competente, observadas as regras de proteção do consumidor, não prevalecendo eleição que impeça o acesso do CONTRATANTE à Justiça.
16.4. A assinatura física ou eletrônica representa concordância integral com o conteúdo do contrato.

Local e data: {{estudio.cidade}}, {{hoje}}.

CONTRATANTE: {{contratante.nomes}}
CONTRATADA: {{estudio.razao}}`;

/** Campos do formulário "Gerar contrato" (chave, rótulo, tipo). */
export const CAMPOS_CONTRATO = [
  ["noiva.nome", "Nome da noiva / contratante principal", "text"],
  ["noiva.cpf", "CPF da noiva", "text"],
  ["noiva.telefone", "Telefone da noiva", "text"],
  ["noivo.nome", "Nome do noivo (opcional)", "text"],
  ["noivo.cpf", "CPF do noivo", "text"],
  ["noivo.telefone", "Telefone do noivo", "text"],
  ["contratante.endereco", "Endereço completo do contratante", "text"],
  ["contratante.email", "E-mail para o contrato", "email"],
  ["evento.data", "Data do evento", "date"],
  ["evento.horario", "Horário de início", "text"],
  ["evento.endereco", "Endereço com detalhes do evento", "text"],
  ["evento.servico", "Serviço contratado (ex.: Pré-wedding, cerimônia e recepção)", "text"],
  ["evento.tempo_cobertura", "Tempo de cobertura (ex.: 5 a 6 horas)", "text"],
  ["evento.local_cerimonia", "Local da cerimônia", "text"],
  ["evento.local_recepcao", "Local da recepção", "text"],
  ["evento.pacote", "Pacote contratado", "text"],
  ["evento.servicos_inclusos", "Serviços inclusos (ex.: Fotografia)", "text"],
  ["evento.equipe", "Equipe prevista (ex.: 2 fotógrafos)", "text"],
  ["evento.observacoes", "Observações (opcional)", "text"],
  ["valor.total", "Valor total (R$)", "text"],
  ["valor.sinal_percentual", "Sinal (%)", "number"],
  ["valor.sinal_data", "Data do pagamento do sinal", "date"],
];
