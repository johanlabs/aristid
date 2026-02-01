const fs = require('fs');
const path = require('path');
const handler = require('../src/handler');

// Arquivo de entrada (roteiro)
const testFile = path.join(__dirname, '../shrek.txt');
const ariFile = testFile + '.ari';
const finalFile = testFile.replace('.txt', '_florescido.txt');

async function run() {
    if (!fs.existsSync(testFile)) {
        throw new Error(`Arquivo não encontrado: ${testFile}`);
    }

    console.log('[BENCHMARK] Usando roteiro shrek.txt');
    console.log('\n--- Aristid Rust Engine: Stress & Clean Benchmark ---');

    // Compressão
    const startComp = Date.now();
    handler.comprimir(testFile);
    const endComp = Date.now();

    // Reconstrução
    const startDecomp = Date.now();
    handler.reconstruir(ariFile);
    const endDecomp = Date.now();

    // Métricas de tamanho
    const originalSize = fs.statSync(testFile).size;
    const compressedSize = fs.statSync(ariFile).size;
    const reduction = ((1 - compressedSize / originalSize) * 100).toFixed(2);

    console.log(`\n[TAMANHO]`);
    console.log(`Entrada: ${(originalSize / 1024).toFixed(2)} KB`);
    console.log(`Saída .ari: ${(compressedSize / 1024).toFixed(2)} KB`);
    console.log(`Redução: ${reduction}%`);

    console.log(`\n[VELOCIDADE]`);
    console.log(`Motor Rust (Comp): ${endComp - startComp}ms`);
    console.log(`Motor Rust (Decomp): ${endDecomp - startDecomp}ms`);

    // Validação de integridade
    const originalText = fs.readFileSync(testFile, 'utf-8');
    const florescidoText = fs.readFileSync(finalFile, 'utf-8');
    const isMatch = originalText === florescidoText;

    console.log(`\nIntegridade: ${isMatch ? '✅ PERFEITA' : '❌ ERRO NA RECONSTRUÇÃO'}`);

    // Cleanup
    console.log('\n[CLEANUP] Removendo arquivos temporários...');
    [ariFile, finalFile].forEach(f => {
        if (fs.existsSync(f)) fs.unlinkSync(f);
    });

    console.log('Fim do Benchmark.');
}

run().catch(console.error);
