package com.sgp.api.controller;

import com.sgp.api.dto.ProjetoRequestDTO;
import com.sgp.api.model.Empresa;
import com.sgp.api.model.Projeto;
import com.sgp.api.repository.EmpresaRepository;
import com.sgp.api.repository.ProjetoRepository;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/projetos")
public class ProjetoController {

    @Autowired
    private ProjetoRepository repository;

    @Autowired
    private EmpresaRepository empresaRepository;

    @PostMapping
    public ResponseEntity<Projeto> salvar(@Valid @RequestBody ProjetoRequestDTO dto) {
        Empresa empresa = buscarEmpresaValida(dto.empresa().id());

        Projeto projeto = new Projeto();
        aplicarDados(projeto, dto, empresa);

        Projeto salvo = repository.save(projeto);
        return ResponseEntity.status(HttpStatus.CREATED).body(salvo);
    }

    @GetMapping
    public ResponseEntity<List<Projeto>> listarTodos() {
        return ResponseEntity.ok(repository.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Projeto> buscarPorId(@PathVariable Long id) {
        return repository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/{id}")
    public ResponseEntity<Projeto> atualizar(@PathVariable Long id, @Valid @RequestBody ProjetoRequestDTO projetoAtualizado) {
        return repository.findById(id)
                .map(projeto -> {
                    Empresa empresa = buscarEmpresaValida(projetoAtualizado.empresa().id());
                    aplicarDados(projeto, projetoAtualizado, empresa);
                    return ResponseEntity.ok(repository.save(projeto));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable Long id) {
        if (repository.existsById(id)) {
            repository.deleteById(id);
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.notFound().build();
    }

    private Empresa buscarEmpresaValida(Long empresaId) {
        return empresaRepository.findById(empresaId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Empresa informada não encontrada."
                ));
    }

    private void aplicarDados(Projeto projeto, ProjetoRequestDTO dto, Empresa empresa) {
        projeto.setEmpresa(empresa);
        projeto.setNomePrograma(dto.nomePrograma());
        projeto.setNomeProjeto(dto.nomeProjeto());
        projeto.setStatusAtual(dto.statusAtual());
        projeto.setPercentualConclusao(dto.percentualConclusao());
        projeto.setDataPrevInicio(dto.dataPrevInicio());
        projeto.setDataPrevFim(dto.dataPrevFim());
        projeto.setDataRealInicio(dto.dataRealInicio());
        projeto.setDataRealFim(dto.dataRealFim());
        projeto.setCustoProjeto(dto.custoProjeto());
        projeto.setValorConsultoria(dto.valorConsultoria());
        projeto.setMetodoProjeto(dto.metodoProjeto());
        projeto.setObjetivoProjeto(dto.objetivoProjeto());
        projeto.setResultadosEsperados(dto.resultadosEsperados());
        projeto.setResultadosAlcancados(dto.resultadosAlcancados());
        projeto.setEquipeAlocada(dto.equipeAlocada());
        projeto.setObservacoes(dto.observacoes());
    }
}