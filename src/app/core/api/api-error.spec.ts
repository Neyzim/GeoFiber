import { HttpErrorResponse } from '@angular/common/http';
import { parseApiError } from './api-error';

function httpError(status: number, error: unknown): HttpErrorResponse {
  return new HttpErrorResponse({ status, error });
}

describe('parseApiError', () => {
  it('explains that the backend is offline (status 0)', () => {
    const result = parseApiError(httpError(0, null));
    expect(result.status).toBe(0);
    expect(result.message).toBe(
      'Não foi possível conectar ao servidor do Geo Fiber. Verifique se o backend está rodando.',
    );
  });

  it('survives an HTML body', () => {
    const result = parseApiError(httpError(502, '<html>Bad Gateway</html>'));
    expect(result.message).toBe('Erro inesperado no servidor. Tente novamente.');
    expect(result.original).toBeNull();
  });

  it('uses the 404 message when the body is null', () => {
    expect(parseApiError(httpError(404, null)).message).toBe(
      'O item não foi encontrado. Ele pode ter sido excluído por outra pessoa.',
    );
  });

  it('explains the login lockout (429)', () => {
    const detail = 'Muitas tentativas de entrar. Espere 15 minutos e tente de novo.';
    expect(parseApiError(httpError(429, { status: 429, detail })).message).toBe(detail);
    expect(parseApiError(httpError(429, null)).message).toBe(
      'Muitas tentativas. Espere alguns minutos e tente de novo.',
    );
  });

  it('keeps the provider and team phrases the backend sends in Portuguese', () => {
    for (const [status, detail] of [
      [403, 'Seu usuário não está em nenhum provedor ativo.'],
      [409, 'Você não pode mudar o próprio papel.'],
      [409, 'Este usuário já está neste provedor.'],
      [409, 'Na demonstração só dá para cadastrar e-mails novos.'],
      [409, 'Este e-mail é de uma conta de demonstração. Use outro e-mail.'],
      [409, 'Este usuário também trabalha para outro provedor; só ele pode trocar a própria senha.'],
    ] as const) {
      expect(parseApiError(httpError(status, { status, detail })).message).toBe(detail);
    }
  });

  it('keeps the demo limit phrases (429 and 503)', () => {
    for (const [status, detail] of [
      [429, 'Muitas demonstrações abertas deste endereço. Espere uma hora e tente de novo.'],
      [503, 'A demonstração está cheia agora. Tente de novo mais tarde.'],
    ] as const) {
      expect(parseApiError(httpError(status, { status, detail })).message).toBe(detail);
    }
  });

  it('translates a detail with a number', () => {
    const result = parseApiError(httpError(409, { status: 409, detail: 'Tray 3 is full' }));
    expect(result.message).toBe('A bandeja 3 está cheia.');
    expect(result.original).toBe('Tray 3 is full');
  });

  it('translates the splice position errors', () => {
    expect(
      parseApiError(httpError(409, { detail: 'Position 6 is already occupied in this tray' })).message,
    ).toBe('A posição 6 desta bandeja já está ocupada.');
    expect(
      parseApiError(httpError(400, { detail: 'Position 13 exceeds tray capacity of 12' })).message,
    ).toBe('A posição 13 não existe: a bandeja tem 12 posições.');
  });

  it('translates the network import errors', () => {
    expect(
      parseApiError(httpError(409, { detail: 'Import has elements that already exist' })).message,
    ).toBe(
      'Alguns itens já existem na rede (alguém importou antes?). Conferimos de novo: revise e importe outra vez.',
    );
    expect(parseApiError(httpError(400, { detail: 'Import exceeds 10000 items' })).message).toBe(
      'O arquivo tem itens demais para uma importação (máximo 10.000). Divida o arquivo.',
    );
    expect(
      parseApiError(httpError(409, { detail: 'Cable has connected fibers and cannot be reshaped' })).message,
    ).toBe('Um cabo com fibras ligadas não pode ter o traçado trocado. Deixe-o como está.');
  });

  it('translates the fiber end', () => {
    const result = parseApiError(httpError(409, { detail: 'Fiber end B is not available' }));
    expect(result.message).toContain('ponta B');
  });

  it('traduz a troca de tipo bloqueada do splitter', () => {
    const result = parseApiError(httpError(409, { detail: 'Splitter outputs are in use' }));
    expect(result.message).toBe('Não dá para trocar: alguma saída deste splitter tem fibra ou cliente ligado.');
  });

  it('translates the connectorized splitter output rule', () => {
    const result = parseApiError(httpError(409, { detail: 'Connectorized splitter outputs do not take fibers' }));
    expect(result.message).toBe(
      'Este splitter tem saídas para clientes: cada saída já é uma porta de atendimento e não recebe fibra.',
    );
  });

  it.each([
    ['Fiber can only be cut at a pass-through box inside its piece', 'Só dá para cortar a fibra numa caixa por onde ela passa.'],
    ['Fiber is not cut at this box', 'Esta fibra não está cortada nesta caixa.'],
    ['Cut fiber ends are in use', 'Desfaça as emendas das duas partes antes de desfazer o corte.'],
    [
      'Cable has fibers cut at a box that would leave or move',
      'Este cabo tem fibras cortadas numa caixa que sairia ou mudaria de lugar na lista.',
    ],
    ['Fiber is cut; undo the cuts first', 'Esta fibra está cortada; desfaça os cortes antes.'],
    ['Fiber is BROKEN and cannot be cut', 'Fibra rompida não pode ser cortada.'],
    ['Fiber is RESERVED and cannot be cut', 'Fibra reservada não pode ser cortada.'],
  ])('sangria: traduz "%s"', (detail, message) => {
    expect(parseApiError(httpError(409, { detail })).message).toBe(message);
  });

  it.each([
    ['Only an output can feed another splitter', 'Ligue a saída de um splitter à entrada de outro.'],
    ['Only an input can be fed', 'Ligue a saída de um splitter à entrada de outro.'],
    ['A splitter cannot feed itself', 'Um splitter não pode alimentar a si mesmo.'],
    ['Splitters must be in the same box', 'Os dois splitters precisam estar na mesma caixa.'],
    ['Splitter port is not free', 'Essa porta do splitter já está em uso.'],
    ['This link would make a loop', 'Essa ligação faria o sinal voltar para o mesmo splitter.'],
    ['Unbalanced splitters need the share of each output', 'Informe a porcentagem de cada saída do splitter desbalanceado.'],
    ['Output shares must have 4 values', 'Informe uma porcentagem para cada uma das 4 saídas.'],
    ['Output shares must add up to 100', 'As porcentagens das saídas precisam somar 100%.'],
    ['Each output share must be between 0 and 100', 'Cada porcentagem fica entre 0 e 100.'],
    ['A PON module with this name already exists', 'Já existe um módulo com esse nome.'],
    ['The class does not belong to the technology', 'Essa classe não é dessa tecnologia.'],
    ['PON module is in use', 'Esse módulo está em uso em alguma porta PON; troque o módulo dessas portas antes.'],
    ['PON module not found', 'Módulo não encontrado. Recarregue a página.'],
    ['Balanced splitters take no output shares', 'Splitter balanceado não leva porcentagens: todas as saídas recebem o mesmo sinal.'],
    [
      'Splitter port is linked to another splitter',
      'Essa porta está ligada a outro splitter; desfaça essa ligação antes.',
    ],
  ])('splitter em splitter: traduz "%s"', (detail, message) => {
    expect(parseApiError(httpError(409, { detail })).message).toBe(message);
  });

  it('translates a broken fiber', () => {
    const result = parseApiError(
      httpError(409, { detail: 'Fiber is BROKEN and cannot be connected' }),
    );
    expect(result.message).toContain('rompida');
  });

  it.each([
    ['A customer with this contract code already exists', 'Já existe um cliente com este código de contrato.'],
    [
      'A fiber with this absolute number already exists in the cable',
      'Já existe uma fibra com este número no cabo.',
    ],
    [
      'An OLT port already exists at this slot and port number',
      'Já existe uma porta PON neste slot e número.',
    ],
    [
      'This tray position is already used by another splice',
      'Esta posição da bandeja já está ocupada por outra fusão.',
    ],
    ['Element is already attached to this cable', 'Este elemento já está na lista do cabo.'],
    ['A tube with this number already exists in the cable', 'Já existe um item com este número aqui.'],
  ])('translates the uniqueness conflict "%s"', (detail, message) => {
    expect(parseApiError(httpError(409, { detail })).message).toBe(message);
  });

  it('falls back to a generic 409 and keeps the original detail', () => {
    const result = parseApiError(httpError(409, { detail: 'Something new' }));
    expect(result.message).toBe('A operação conflita com dados já cadastrados.');
    expect(result.original).toBe('Something new');
  });

  it('collects field errors from a validation problem', () => {
    const result = parseApiError(
      httpError(400, {
        detail: 'Invalid request content.',
        errors: [{ field: 'name', message: 'não deve estar em branco' }],
      }),
    );
    expect(result.fieldErrors).toEqual({ name: 'não deve estar em branco' });
    expect(result.message).toBe('Verifique os campos destacados.');
  });

  it('does not throw for a non-http error', () => {
    const result = parseApiError(new Error('x'));
    expect(result.status).toBe(0);
    expect(result.message).toBeTruthy();
  });

  describe('autenticação e papéis', () => {
    const passthrough: [number, string][] = [
      [403, 'Seu acesso é só para consultar a rede.'],
      [403, 'Acesso negado.'],
      [401, 'Credenciais inválidas ou sessão expirada.'],
      [409, 'E-mail já cadastrado.'],
      [409, 'Você não pode desativar a própria conta.'],
      [400, 'A senha precisa ter pelo menos 8 caracteres.'],
      [404, 'Usuário não encontrado.'],
    ];
    for (const [status, detail] of passthrough) {
      it(`usa o texto do backend: ${detail}`, () => {
        expect(parseApiError(httpError(status, { status, detail })).message).toBe(detail);
      });
    }

    it('dá frases próprias para 401 e 403 sem detalhe', () => {
      expect(parseApiError(httpError(401, null)).message).toBe('Sua sessão expirou. Entre novamente.');
      expect(parseApiError(httpError(403, null)).message).toBe('Você não tem permissão para fazer isso.');
    });

    it('troca "Autenticação necessária." pela frase de sessão expirada', () => {
      expect(parseApiError(httpError(401, { detail: 'Autenticação necessária.' })).message).toBe(
        'Sua sessão expirou. Entre novamente.',
      );
    });
  });

  it('explains why a cable cannot be deleted', () => {
    expect(parseApiError(httpError(409, { detail: 'Cable has connected fibers' })).message).toBe(
      'O cabo tem fibras ligadas. Desfaça as fusões e ligações antes de excluir.',
    );
    expect(parseApiError(httpError(409, { detail: 'Cable has reserved fibers' })).message).toBe(
      'O cabo tem fibras reservadas. Libere-as antes de excluir.',
    );
  });
});
