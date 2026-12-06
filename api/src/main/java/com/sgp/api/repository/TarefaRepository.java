package com.sgp.api.repository;

import com.sgp.api.model.Tarefa;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TarefaRepository extends JpaRepository<Tarefa, Long> {
    // Método customizado para buscar todas as tarefas de um projeto específico
    List<Tarefa> findByProjetoId(Long idProjeto);
}