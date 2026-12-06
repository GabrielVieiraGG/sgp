package com.sgp.api.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "projeto")
public class Projeto {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_projeto")
    private Long idProjeto;

    @ManyToOne
    @JoinColumn(name = "id_empresa", nullable = false)
    private Empresa empresa;

    @Column(name = "nome_programa")
    private String nomePrograma;

    @Column(name = "nome_projeto", nullable = false)
    private String nomeProjeto;

    @Column(name = "status_atual")
    private String statusAtual;

    @Column(name = "percentual_conclusao")
    private Integer percentualConclusao;

    @Column(name = "data_prev_inicio")
    private LocalDate dataPrevInicio;

    @Column(name = "data_prev_fim")
    private LocalDate dataPrevFim;

    @Column(name = "data_real_inicio")
    private LocalDate dataRealInicio;

    @Column(name = "data_real_fim")
    private LocalDate dataRealFim;

    @Column(name = "custo_projeto")
    private BigDecimal custoProjeto;

    @Column(name = "valor_consultoria")
    private BigDecimal valorConsultoria;

    @Column(name = "metodo_projeto")
    private String metodoProjeto;

    @Column(name = "objetivo_projeto")
    private String objetivoProjeto;

    @Column(name = "resultados_esperados")
    private String resultadosEsperados;

    @Column(name = "resultados_alcancados")
    private String resultadosAlcancados;

    @Column(name = "equipe_alocada")
    private String equipeAlocada;

    @Column(name = "observacoes")
    private String observacoes;

    public Projeto() {}

    public Long getId() { return idProjeto; }
    public void setId(Long id) { this.idProjeto = id; }

    public Empresa getEmpresa() { return empresa; }
    public void setEmpresa(Empresa empresa) { this.empresa = empresa; }

    public String getNomePrograma() { return nomePrograma; }
    public void setNomePrograma(String nomePrograma) { this.nomePrograma = nomePrograma; }

    public String getNomeProjeto() { return nomeProjeto; }
    public void setNomeProjeto(String nomeProjeto) { this.nomeProjeto = nomeProjeto; }

    public String getStatusAtual() { return statusAtual; }
    public void setStatusAtual(String statusAtual) { this.statusAtual = statusAtual; }

    public Integer getPercentualConclusao() { return percentualConclusao; }
    public void setPercentualConclusao(Integer percentualConclusao) { this.percentualConclusao = percentualConclusao; }

    public LocalDate getDataPrevInicio() { return dataPrevInicio; }
    public void setDataPrevInicio(LocalDate dataPrevInicio) { this.dataPrevInicio = dataPrevInicio; }

    public LocalDate getDataPrevFim() { return dataPrevFim; }
    public void setDataPrevFim(LocalDate dataPrevFim) { this.dataPrevFim = dataPrevFim; }

    public LocalDate getDataRealInicio() { return dataRealInicio; }
    public void setDataRealInicio(LocalDate dataRealInicio) { this.dataRealInicio = dataRealInicio; }

    public LocalDate getDataRealFim() { return dataRealFim; }
    public void setDataRealFim(LocalDate dataRealFim) { this.dataRealFim = dataRealFim; }

    public BigDecimal getCustoProjeto() { return custoProjeto; }
    public void setCustoProjeto(BigDecimal custoProjeto) { this.custoProjeto = custoProjeto; }

    public BigDecimal getValorConsultoria() { return valorConsultoria; }
    public void setValorConsultoria(BigDecimal valorConsultoria) { this.valorConsultoria = valorConsultoria; }

    public String getMetodoProjeto() { return metodoProjeto; }
    public void setMetodoProjeto(String metodoProjeto) { this.metodoProjeto = metodoProjeto; }

    public String getObjetivoProjeto() { return objetivoProjeto; }
    public void setObjetivoProjeto(String objetivoProjeto) { this.objetivoProjeto = objetivoProjeto; }

    public String getResultadosEsperados() { return resultadosEsperados; }
    public void setResultadosEsperados(String resultadosEsperados) { this.resultadosEsperados = resultadosEsperados; }

    public String getResultadosAlcancados() { return resultadosAlcancados; }
    public void setResultadosAlcancados(String resultadosAlcancados) { this.resultadosAlcancados = resultadosAlcancados; }

    public String getEquipeAlocada() { return equipeAlocada; }
    public void setEquipeAlocada(String equipeAlocada) { this.equipeAlocada = equipeAlocada; }

    public String getObservacoes() { return observacoes; }
    public void setObservacoes(String observacoes) { this.observacoes = observacoes; }
}