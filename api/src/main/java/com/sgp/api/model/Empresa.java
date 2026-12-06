package com.sgp.api.model;

import jakarta.persistence.*;

@Entity
@Table(name = "empresa")
public class Empresa {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_empresa")
    private Long idEmpresa;

    @Column(name = "nome_empresa", nullable = false)
    private String nomeEmpresa;

    @Column(name = "setor_atuacao")
    private String setorAtuacao;

    @Column(name = "contato_gerencial")
    private String contatoGerencial;

    @Column(name = "contato_operacional")
    private String contatoOperacional;

    // Construtor vazio obrigatório para o JPA
    public Empresa() {}

    // Getters e Setters
    public Long getId() { return idEmpresa; }
    public void setId(Long id) { this.idEmpresa = id; }

    public String getNomeEmpresa() { return nomeEmpresa; }
    public void setNomeEmpresa(String nomeEmpresa) { this.nomeEmpresa = nomeEmpresa; }

    public String getSetorAtuacao() { return setorAtuacao; }
    public void setSetorAtuacao(String setorAtuacao) { this.setorAtuacao = setorAtuacao; }

    public String getContatoGerencial() { return contatoGerencial; }
    public void setContatoGerencial(String contatoGerencial) { this.contatoGerencial = contatoGerencial; }

    public String getContatoOperacional() { return contatoOperacional; }
    public void setContatoOperacional(String contatoOperacional) { this.contatoOperacional = contatoOperacional; }
}