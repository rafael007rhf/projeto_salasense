#include <Wire.h>
#include <Adafruit_Sensor.h>
#include <Adafruit_BME280.h>
#include <BH1750.h>
#include <SPI.h>
#include <SD.h>

#define PINO_RUIDO 34
#define PINO_SD_CS 5

Adafruit_BME280 bme;
BH1750 sensorLuz;

unsigned long intervaloLeitura = 300000; // 5 minutos
unsigned long ultimaLeitura = 0;
void iniciarBME280();
void iniciarBH1750();
void iniciarMicroSD();
void criarCabecalhoCSV();

float lerTemperatura();
float lerUmidade();
float lerPressao();
float lerLuminosidade();
int lerRuidoNormalizado();

int calcularIndice(float temperatura, float umidade, float luminosidade, int ruido);
String classificarIndice(int indice);

void salvarDadosCSV(
  float temperatura,
  float umidade,
  float pressao,
  float luminosidade,
  int ruido,
  int indice,
  String classificacao
);

void mostrarNoSerial(
  float temperatura,
  float umidade,
  float pressao,
  float luminosidade,
  int ruido,
  int indice,
  String classificacao
);

void setup() {
  Serial.begin(115200);
  delay(1000);

  Wire.begin();

  iniciarBME280();
  iniciarBH1750();
  iniciarMicroSD();
  criarCabecalhoCSV();

  Serial.println("SalaSense iniciado com sucesso.");
}

void loop() {
  unsigned long agora = millis();

  if (agora - ultimaLeitura >= intervaloLeitura || ultimaLeitura == 0) {
    ultimaLeitura = agora;

    float temperatura = lerTemperatura();
    float umidade = lerUmidade();
    float pressao = lerPressao();
    float luminosidade = lerLuminosidade();
    int ruido = lerRuidoNormalizado();

    int indice = calcularIndice(temperatura, umidade, luminosidade, ruido);
    String classificacao = classificarIndice(indice);

    salvarDadosCSV(
      temperatura,
      umidade,
      pressao,
      luminosidade,
      ruido,
      indice,
      classificacao
    );

    mostrarNoSerial(
      temperatura,
      umidade,
      pressao,
      luminosidade,
      ruido,
      indice,
      classificacao
    );
  }
}

void iniciarBME280() {
  bool status = bme.begin(0x76);

  if (!status) {
    Serial.println("Erro: BME280 nao encontrado. Teste o endereco 0x77.");
    while (1);
  }

  Serial.println("BME280 iniciado.");
}

void iniciarBH1750() {
  sensorLuz.begin();
  Serial.println("BH1750 iniciado.");
}

void iniciarMicroSD() {
  if (!SD.begin(PINO_SD_CS)) {
    Serial.println("Erro: cartao microSD nao iniciado.");
    while (1);
  }

  Serial.println("Cartao microSD iniciado.");
}

float lerTemperatura() {
  return bme.readTemperature();
}

float lerUmidade() {
  return bme.readHumidity();
}

float lerPressao() {
  return bme.readPressure() / 100.0F;
}

float lerLuminosidade() {
  return sensorLuz.readLightLevel();
}

int lerRuidoNormalizado() {
  int valorAnalogico = analogRead(PINO_RUIDO);
  int ruido = map(valorAnalogico, 0, 4095, 0, 100);

  if (ruido < 0) ruido = 0;
  if (ruido > 100) ruido = 100;

  return ruido;
}

int calcularIndice(float temperatura, float umidade, float luminosidade, int ruido) {
  int pontos = 100;

  if (temperatura < 18 || temperatura > 32) {
    pontos -= 30;
  } else if (temperatura < 20 || temperatura > 28) {
    pontos -= 15;
  }

  if (umidade < 30 || umidade > 75) {
    pontos -= 20;
  } else if (umidade < 40 || umidade > 70) {
    pontos -= 10;
  }

  if (luminosidade < 200) {
    pontos -= 25;
  } else if (luminosidade < 300) {
    pontos -= 15;
  }

  if (ruido > 75) {
    pontos -= 25;
  } else if (ruido > 60) {
    pontos -= 15;
  } else if (ruido > 50) {
    pontos -= 8;
  }

  if (pontos < 0) pontos = 0;
  if (pontos > 100) pontos = 100;

  return pontos;
}

String classificarIndice(int indice) {
  if (indice >= 80) {
    return "Adequado";
  } else if (indice >= 60) {
    return "Atencao";
  } else {
    return "Inadequado";
  }
}

void criarCabecalhoCSV() {
  if (!SD.exists("/dados.csv")) {
    File arquivo = SD.open("/dados.csv", FILE_WRITE);

    if (arquivo) {
      arquivo.println("tempo_ms,temperatura,umidade,pressao,luminosidade,ruido,indice,classificacao");
      arquivo.close();
      Serial.println("Arquivo CSV criado.");
    } else {
      Serial.println("Erro ao criar arquivo CSV.");
    }
  }
}

void salvarDadosCSV(
  float temperatura,
  float umidade,
  float pressao,
  float luminosidade,
  int ruido,
  int indice,
  String classificacao
) {
  File arquivo = SD.open("/dados.csv", FILE_APPEND);

  if (arquivo) {
    arquivo.print(millis());
    arquivo.print(",");
    arquivo.print(temperatura);
    arquivo.print(",");
    arquivo.print(umidade);
    arquivo.print(",");
    arquivo.print(pressao);
    arquivo.print(",");
    arquivo.print(luminosidade);
    arquivo.print(",");
    arquivo.print(ruido);
    arquivo.print(",");
    arquivo.print(indice);
    arquivo.print(",");
    arquivo.println(classificacao);

    arquivo.close();

    Serial.println("Dados salvos no microSD.");
  } else {
    Serial.println("Erro ao abrir dados.csv.");
  }
}

void mostrarNoSerial(
  float temperatura,
  float umidade,
  float pressao,
  float luminosidade,
  int ruido,
  int indice,
  String classificacao
) {
  Serial.println("----- Leitura SalaSense -----");

  Serial.print("Temperatura: ");
  Serial.print(temperatura);
  Serial.println(" C");

  Serial.print("Umidade: ");
  Serial.print(umidade);
  Serial.println(" %");

  Serial.print("Pressao: ");
  Serial.print(pressao);
  Serial.println(" hPa");

  Serial.print("Luminosidade: ");
  Serial.print(luminosidade);
  Serial.println(" lux");

  Serial.print("Ruido relativo: ");
  Serial.println(ruido);

  Serial.print("Indice: ");
  Serial.println(indice);

  Serial.print("Classificacao: ");
  Serial.println(classificacao);

  Serial.println("-----------------------------");
}